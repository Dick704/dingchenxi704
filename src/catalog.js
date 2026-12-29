// The only place where individual works are assigned to collections.
// Frame arrays belong to their work and never become separate gallery entries.
const shot=(src,label,extra={})=>({src,label,...extra});
const stills=(prefix,names)=>names.map((name,n)=>shot('art/'+prefix+'-'+(n+1)+'.webp',name));
const gh='https://github.com/Dick704/';
const ink='assets/wallpaper.webp';
const blue='art/lan-art.webp';
const coffee='assets/cover.webp';
const type=(id,name,en,cover,color,works)=>({id,name,en,cover,color,works});
const lightFrames=['光环','棱镜','极光','涟漪','折射','光带','脉冲','偏转','潮汐'].map((label,fx)=>({label,fx}));

export const collections=[
 type('terminal','终端主题','TERMINAL THEMES',ink,[.46,.84,.80],[
   {id:'lihenyan',name:'离恨烟',by:'公孙离 · Kiseki 2.0.0',cover:shot(ink,'水墨全景',{pos:'80% 50%'}),
    description:'把红绸和伞留在右侧。左侧的墨色渐深，托住点阵题字和命令行。',
    frames:[shot(ink,'水墨全景'),...[
      ['发饰','81% 12%',3.7],['纸伞','99% 19%',3.75],['朱绸','53% 41%',2.3],
      ['墨痕','38% 84%',2.4],['侧影','29% 14%',2.4],['衣饰','79% 36%',3.25],['金线','60% 79%',3.05]
    ].map(([label,pos,zoom])=>shot(ink,label,{pos,zoom})),{label:'点阵题字',seal:true},{label:'终端配色',colors:true}],
    action:'预览终端',terminal:true,download:'下载源码 ZIP',url:gh+'kiseki-theme-lihenyan/archive/refs/tags/v2.0.0.zip',
    release:gh+'kiseki-theme-lihenyan/releases/tag/v2.0.0',
    notes:'解压后使用 theme 目录。角色与原画归腾讯及相应权利人所有。'},
   {id:'lan',name:'澜 · 逐花归海',by:'澜 · Kiseki 1.0.0',cover:shot(blue,'逐花归海',{pos:'78% 50%'}),
    description:'深靛色衬托刀锋的冷光。左上角的「逐花歸海」分作两行，用点阵排成方印。',
    frames:[shot(blue,'逐花归海'),shot('art/lan.webp','社区版终端'),shot(blue,'刀锋',{pos:'90% 47%',zoom:2.1}),shot(blue,'流光',{pos:'64% 90%',zoom:2.6})],
    action:'预览终端',terminal:true,download:'下载主题包',url:gh+'kiseki-theme-zhuhuaguihai/releases/download/v1.0.0/zhuhuaguihai-1.0.0.tar.gz',
    release:gh+'kiseki-theme-zhuhuaguihai/releases/tag/v1.0.0',notes:'Kiseki 社区版。角色与原画归腾讯及相应权利人所有。',
    credit:['壁纸来源','https://www.bilibili.com/video/BV1fk4y1D7Gv/']}
 ]),
 type('commercial','商业宣传片','COMMERCIAL FILMS',coffee,[1,.51,.22],[
   {id:'luckin',strip:true,name:'一滴成鹿',by:'瑞幸咖啡 · 个人 CG 概念片',cover:shot(coffee,'鹿影'),
    description:'咖啡豆落下，研磨、萃取，最后一笔奶泡在杯中勾出鹿的轮廓。',
    action:'观看短片',video:'assets/film.mp4',
    frames:[shot('assets/latte.webp','鹿影'),...[
      ['04.6','包装'],['05.4','落豆'],['06.6','跃起'],['07.5','烘焙'],['09.5','研磨'],['11.4','落粉'],['13.5','水滴'],['15.4','融合'],['17.6','萃取'],['18.6','流动'],['19.6','入杯'],['21.6','拉花']
    ].map(([n,name])=>shot('art/f'+n+'.webp',name))]},
   {id:'sony',strip:true,name:'感官之外',by:'索尼 · 非官方概念片',cover:shot('art/sony-6.webp','夜赛'),
    description:'从黑胶唱片的纹路切入赛道。镜头穿过相机、耳机和屏幕，追随同一段引擎声。',
    frames:stills('sony',['唱针','黑胶','取景器','影像环','声波','夜赛','落版']),start:5,
    notes:'AI 辅助创作。夜赛车模 Car Concept © 2024 Eric Chadwick, Darmstadt Graphics Group GmbH。已修改车漆、尾翼、车轮、灯光和号牌。',
    credit:['模型来源','https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept'],license:true}
 ]),
 type('film','电影短片','SHORT FILMS','art/echo-6.webp',[.28,.72,1],[
   {id:'echo',strip:true,name:'万物有解 · 回声',by:'科幻短片 · 精选剧照',cover:shot('art/echo-6.webp','黄金唱片'),
    description:'2077 年，一则虚构的新闻快讯带回了旅行者号的消息。人类发往宇宙的问候，有了回音。',
    frames:stills('echo',['信号','显像管','像素','2077 年快讯','穿越','黄金唱片','回信']),start:5,ratio:2.4}
 ]),
 type('mv','MV','MUSIC VIDEOS','art/moon-5.webp',[1,.56,.40],[
   {id:'moon',strip:true,name:'星月神话',by:'音乐影像 · 精选剧照',cover:shot('art/moon-5.webp','暮色'),
    description:'一块靛蓝的布，串起水边的相遇、落雪的长街，以及多年后仍亮着的那扇窗。',
    frames:stills('moon',['弯月','水边','相遇','半匹布','暮色','长廊','回望','雪夜','远行']),start:4}
 ]),
 type('interaction','交互设计','INTERACTION',null,[.48,.54,1],[
   {id:'704',strip:true,name:'704 光影习作',by:'WebGL · 交互实验',cover:lightFrames[0],
    description:'移动指针，观察光环、棱镜和极光怎样响应。选一张画面，进入对应的光效。',
    action:'体验光效',live:true,frames:lightFrames,ratio:1.6},
   {id:'abyss',name:'ABYSS',by:'DeepSeek Harness · R21 RC2',cover:shot('art/abyss.webp','ABYSS'),
    description:'为 DeepSeek Harness 设计的非官方启动插件。点击胸盘唤醒机甲，灯光、投影和声音随操作变化。',
    frames:[shot('art/abyss.webp','机库'),shot('art/abyss.webp','胸盘',{pos:'50% 81%',zoom:2.65}),shot('art/abyss.webp','面甲',{pos:'50% 5%',zoom:2.8})],
    url:gh+'dsh-startup-abyss/releases/download/r21-rc2/ABYSS-R21-RC2.zip',download:'下载桌面版',
    release:gh+'dsh-startup-abyss/releases/tag/r21-rc2',notes:'公开候选版。Web 插件和校验文件见 GitHub 发布页。'}
 ])
];
export const number=n=>String(n).padStart(2,'0');
export function collectionFor(key){
 return collections.find(group=>group.id===key||group.works.some(work=>work.id===key));
}
