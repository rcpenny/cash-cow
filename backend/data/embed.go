package factorydata

import "embed"

// FactorySheet4PlusJSON embeds the generated Eastmoney F10 dataset
// for all A-share cash cow companies with score >= 4.0 (428 new + 21 core).
//
//go:embed factory_sheet_4plus.json
var FactorySheet4PlusJSON []byte

// LogosFS embeds the local 128x128 woodcut PNG logos for all 428 newly added >= 4.0 companies.
//
//go:embed logos/*.png
var LogosFS embed.FS
