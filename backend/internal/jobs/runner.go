package jobs

import (
	"context"
	"fmt"
	"sort"
)

// Job 是所有每日定时任务的统一接口（适配 CLI 与 Serverless 定时触发器）。
type Job interface {
	Name() string
	Run(ctx context.Context) error
}

// Registry 管理所有已注册的定时任务。
type Registry struct {
	jobs map[string]Job
}

func NewRegistry(list ...Job) *Registry {
	r := &Registry{jobs: make(map[string]Job, len(list))}
	for _, j := range list {
		r.jobs[j.Name()] = j
	}
	return r
}

func (r *Registry) Names() []string {
	names := make([]string, 0, len(r.jobs))
	for name := range r.jobs {
		names = append(names, name)
	}
	sort.Strings(names)
	return names
}

func (r *Registry) Run(ctx context.Context, name string) error {
	j, ok := r.jobs[name]
	if !ok {
		return fmt.Errorf("unknown job %q (available: %v)", name, r.Names())
	}
	return j.Run(ctx)
}
