package consts

// Sector 对应 companies.sector（大类行业编码）。
// 编码一经分配不得修改或复用；废弃时仅在代码中标注，不删除编号。
type Sector uint8

const (
	SectorEnergy    Sector = 1 // 能源
	SectorConsumer  Sector = 2 // 消费
	SectorFinance   Sector = 3 // 金融
	SectorIndustry  Sector = 4 // 工业
	SectorTech      Sector = 5 // 科技
	SectorPharma    Sector = 6 // 医药
	SectorUtility   Sector = 7 // 公用
	SectorTransport Sector = 8 // 交运
	SectorMaterial  Sector = 9 // 材料
)

var SectorName = map[Sector]string{
	SectorEnergy:    "能源",
	SectorConsumer:  "消费",
	SectorFinance:   "金融",
	SectorIndustry:  "工业",
	SectorTech:      "科技",
	SectorPharma:    "医药",
	SectorUtility:   "公用",
	SectorTransport: "交运",
	SectorMaterial:  "材料",
}

func (s Sector) Name() string {
	return SectorName[s]
}

func (s Sector) Valid() bool {
	_, ok := SectorName[s]
	return ok
}

// SubSector 对应 companies.sub_sector（细分行业编码）。
// 编码一经分配不得修改或复用；废弃时仅在代码中标注，不删除编号。
type SubSector uint16

const (
	SubSectorPremiumBaijiu  SubSector = 1  // 高端白酒
	SubSectorStrongBaijiu   SubSector = 2  // 浓香白酒
	SubSectorRetailBanking  SubSector = 3  // 零售金融
	SubSectorSmartMfg       SubSector = 4  // 智能制造
	SubSectorHydropower     SubSector = 5  // 水力发电
	SubSectorEnergyMining   SubSector = 6  // 能源矿山
	SubSectorDigitalTech    SubSector = 7  // 数字科技
	SubSectorDairy          SubSector = 8  // 乳业牧场
	SubSectorStateBanking   SubSector = 9  // 国有大行
	SubSectorInsurance      SubSector = 10 // 综合保险
	SubSectorOilGas         SubSector = 11 // 油气开采
	SubSectorFoodBeverage   SubSector = 12 // 食品饮料
	SubSectorAutoMfg        SubSector = 13 // 汽车制造
	SubSectorHighway        SubSector = 14 // 高速公路
	SubSectorTelecom        SubSector = 15 // 通信运营
	SubSectorPharma         SubSector = 16 // 中药保健
	SubSectorRailPort       SubSector = 17 // 铁路港口
	SubSectorMetalsMining   SubSector = 18 // 有色矿业
	SubSectorMaterials      SubSector = 19 // 化工建材
	SubSectorMedDevice      SubSector = 20 // 医疗器械
	SubSectorMediaPub       SubSector = 21 // 传媒出版
	SubSectorNuclear        SubSector = 22 // 核力发电
	SubSectorLogistics      SubSector = 23 // 快递航运
	SubSectorElectrical     SubSector = 24 // 电工电气
)

var SubSectorName = map[SubSector]string{
	SubSectorPremiumBaijiu: "高端白酒",
	SubSectorStrongBaijiu:  "浓香白酒",
	SubSectorRetailBanking: "零售金融",
	SubSectorSmartMfg:      "智能制造",
	SubSectorHydropower:    "水力发电",
	SubSectorEnergyMining:  "能源矿山",
	SubSectorDigitalTech:   "数字科技",
	SubSectorDairy:         "乳业牧场",
	SubSectorStateBanking:  "国有大行",
	SubSectorInsurance:     "综合保险",
	SubSectorOilGas:        "油气开采",
	SubSectorFoodBeverage:  "食品饮料",
	SubSectorAutoMfg:       "汽车制造",
	SubSectorHighway:       "高速公路",
	SubSectorTelecom:       "通信运营",
	SubSectorPharma:        "中药保健",
	SubSectorRailPort:      "铁路港口",
	SubSectorMetalsMining:  "有色矿业",
	SubSectorMaterials:     "化工建材",
	SubSectorMedDevice:     "医疗器械",
	SubSectorMediaPub:      "传媒出版",
	SubSectorNuclear:       "核力发电",
	SubSectorLogistics:     "快递航运",
	SubSectorElectrical:    "电工电气",
}

func (s SubSector) Name() string {
	return SubSectorName[s]
}

func (s SubSector) Valid() bool {
	_, ok := SubSectorName[s]
	return ok
}
