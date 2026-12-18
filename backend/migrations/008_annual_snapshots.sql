-- 用户层：历年不可变封存账本（致股东信快照）

USE cash_cow;

CREATE TABLE IF NOT EXISTS annual_snapshots (
  openid         VARCHAR(64)    NOT NULL,
  fiscal_year    SMALLINT       NOT NULL,
  total_dividend DECIMAL(16, 2) NOT NULL,
  snapshot_json  JSON           NOT NULL COMMENT '当年封存持仓、实物产出与签收明细',
  sealed_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (openid, fiscal_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
