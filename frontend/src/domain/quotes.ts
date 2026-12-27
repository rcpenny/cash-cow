export interface OwnerQuote {
  text: string;
  author: 'WARREN BUFFETT' | 'CHARLIE MUNGER';
}

/**
 * 50 条巴菲特与芒格关于好公司、所有者盈余、自由现金流、护城河与长期持有的经典语录
 * （合规口径：仅传递企业主长期视角，不构成买卖建议）
 */
export const OWNER_QUOTES: OwnerQuote[] = [
  // --- Warren Buffett (1 - 30) ---
  {
    author: 'WARREN BUFFETT',
    text: '查理和我不是选股者，我们是选企业者；持仓是一组好公司的藏品。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '一项生意的内在价值，就是它在余生中能够源源不断产生的自由现金流折现。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '时间是优秀企业的朋友，却是平庸企业的敌人。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '真正伟大的生意，不需要不断往里砸钱，却能一年比一年吐出更多现金。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '如果你不打算持有一家公司十年，那就连十分钟也不要拥有它。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '我们最喜欢的持有期限是：永远。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '我宁愿以合理的价格买下一家非凡的公司，也不愿以便宜的价格买下一家平庸的公司。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '如果一生只有一张 20 孔的打孔卡，你会对每一家入选的公司慎之又慎。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '买股票就是买公司的一部分，别把自己当成盯着报价屏的交易员。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '市场先生每天都来吆喝报价，他是来为你服务的，而不是来指导你的。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '真正的护城河，是在竞争对手环伺下依然能守住高资本回报率的能力。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '好生意就像一座被宽阔护城河环绕的经济城堡，而且护城河每年还在加宽。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '衡量一家公司赚钱质量，要看「所有者盈余」，而不是账面修饰出来的利润。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '最糟糕的生意是那种增长很快、却永远需要吞噬大量资本、几乎不产现金的生意。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '最好的生意是那种每隔几年就能多赚很多钱，却几乎不需要新增资本开支的生意。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '当一家优秀公司以低于内在价值的价格回购并注销股份，留守股东的权益就会静静变厚。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '就算股市明天关门五年，只要名下的实业照常赚钱分红，我也完全睡得着觉。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '不要盯着球场上的记分牌，要把目光放在球场上真正踢球的企业经营上。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '评估一家生意的首要问题，是看它有没有定价权——提价时不需要先开会祈祷。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '你不需要跨过七英尺的栏杆，只要到处寻找一英尺高、能轻松迈过去的栏杆。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '你不需要精通每一家公司，只需要把自己能力圈里的少数好生意看透。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '今天有人坐在树荫下乘凉，是因为很久以前有人种下了一棵树。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '自由现金流不会说谎，它是企业真正能交到股东手里的真金白银。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '只有当潮水退去的时候，你才知道谁一直在裸泳。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '复利就像滚雪球，最重要的是找到很湿的雪和一道很长的坡。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '比起预测明天的宏观风雨，把精力花在寻找能穿越风暴的百年实业上更有用。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '当你真正拥有一家像喜诗糖果那样的现金奶牛，时间会把它的现金流越滚越大。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '把注意力从每天的股价波动，移回名下企业的营收、现金流与分红上。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '投资里没有「三振出局」，你可以站在本垒板上耐心等待最甜的那一颗球。',
  },
  {
    author: 'WARREN BUFFETT',
    text: '如果一家公司的产品十年后人们依然离不开它，它就值得你放进长期视野。',
  },

  // --- Charlie Munger (31 - 50) ---
  {
    author: 'CHARLIE MUNGER',
    text: '长期来看，一只股票的回报很难大幅超过这家企业本身的资本回报率。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '赚大钱不靠买进卖出，而靠安安静静地坐着等待。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '复利的第一条铁律是：永远不要在没有必要的时候打断它。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '有一种生意，你年底盘点时发现利润都在车间里生锈的机器上；我们要找的，是利润变成现金堆在账上的生意。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '买进真正伟大的公司，然后什么都别做，静静看着它把现金流滚厚。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '在漫长的人生里，你其实只需要抓住少数几家真正了不起的企业就足够了。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '好的企业主心态，是把精力花在理解生意的本质，而不是猜测市场的噪音。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '如果一门生意靠不断举债才能维持表面繁荣，那它绝不是能让人安睡的资产。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '与其每天忙忙碌碌折腾几十个平庸想法，不如把耐心留给最清晰的那几家好公司。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '真正的长期主义，是明知道外面喧嚣不断，依然能守住自己那几棵正在扎根的大树。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '反过来想，总是反过来想：先避开那些吞噬现金、没有壁垒的烂生意。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '我们宁可看起来慢一点、笨一点，也绝不去碰自己看不懂现金流来源的生意。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '一家公司如果每年都能把赚来的现金大方回馈股东，时间会替它证明一切。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '好企业的标志很简单：它让平庸的竞争对手拼尽全力，却依然追不上它的现金流。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '持有优质资产需要一种罕见的品质——在什么都不需要做的时候，真的什么都不做。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '商业世界里最迷人的魔法，就是高资本回报率加上漫长的时间。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '如果一家公司没有持续的自由现金流，再动听的故事也只是纸上谈兵。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '保持理性，保持耐心，把好公司当成陪伴自己穿越周期的长期伙伴。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '别让短期的情绪波动，替你卖掉了一家未来十年还会不断创造现金的好企业。',
  },
  {
    author: 'CHARLIE MUNGER',
    text: '真正的好生意很少，所以一旦遇见，就要像收藏传家宝一样珍惜它。',
  },
];
