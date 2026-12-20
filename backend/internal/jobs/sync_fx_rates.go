package jobs

import (
	"context"
	"encoding/json"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"time"

	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

const DefaultFXEndpoint = "https://open.er-api.com/v6/latest/CNY"

// SyncFXRatesJob 拉取最新外币兑 CNY 汇率并落盘 fx_rates（全 math/big.Rat 精确倒数，保留 6 位小数）。
type SyncFXRatesJob struct {
	Store      store.Store
	HTTPClient *http.Client
	Endpoint   string
	Currencies []string
}

func NewSyncFXRatesJob(st store.Store) *SyncFXRatesJob {
	return &SyncFXRatesJob{
		Store:      st,
		HTTPClient: &http.Client{Timeout: 10 * time.Second},
		Endpoint:   DefaultFXEndpoint,
		Currencies: []string{"HKD", "USD"},
	}
}

func (j *SyncFXRatesJob) Name() string {
	return "sync_fx_rates"
}

type openERAPIResponse struct {
	Result string                 `json:"result"`
	Rates  map[string]json.Number `json:"rates"`
}

func (j *SyncFXRatesJob) Run(ctx context.Context) error {
	endpoint := j.Endpoint
	if endpoint == "" {
		endpoint = DefaultFXEndpoint
	}
	client := j.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}
	currencies := j.Currencies
	if len(currencies) == 0 {
		currencies = []string{"HKD", "USD"}
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return fmt.Errorf("build fx request: %w", err)
	}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("fetch fx rates: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("fx endpoint returned HTTP %d", resp.StatusCode)
	}

	dec := json.NewDecoder(resp.Body)
	dec.UseNumber()
	var payload openERAPIResponse
	if err := dec.Decode(&payload); err != nil {
		return fmt.Errorf("decode fx response: %w", err)
	}
	if payload.Result != "" && strings.ToLower(payload.Result) != "success" {
		return fmt.Errorf("fx api result=%q", payload.Result)
	}

	now := time.Now().Format(time.RFC3339)
	out := make([]model.FXRate, 0, len(currencies))
	for _, cur := range currencies {
		raw, ok := payload.Rates[cur]
		if !ok {
			return fmt.Errorf("currency %s missing in fx response", cur)
		}
		// open.er-api.com/v6/latest/CNY 返回 1 CNY = X 外币，取倒数得 1 外币 = (1/X) CNY
		cnyToCur, ok := new(big.Rat).SetString(strings.TrimSpace(raw.String()))
		if !ok || cnyToCur.Sign() <= 0 {
			return fmt.Errorf("invalid fx rate for %s: %q", cur, raw.String())
		}
		curToCNY := new(big.Rat).Inv(cnyToCur)
		out = append(out, model.FXRate{
			Currency:  cur,
			RateToCNY: curToCNY.FloatString(6),
			UpdatedAt: now,
		})
	}

	if err := j.Store.SaveFXRates(out); err != nil {
		return fmt.Errorf("save fx rates: %w", err)
	}
	return nil
}
