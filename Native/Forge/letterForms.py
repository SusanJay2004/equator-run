"""Export a small OFL outline set for physical signs, monitors and inlays."""
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from pathlib import Path
import os,json,string

work=Path(os.environ['EQUATOR_WORK'])
font=TTFont(work.parent/'Equator'/'Content'/'IsleData'/'Type'/'NotoSansCJKsc-Bold.otf')
cmap=font.getBestCmap()
glyphs=font.getGlyphSet()
class PathPen(BasePen):
    def __init__(self):
        super().__init__(glyphs)
        self.edges=[]
    def add(self,op,*pts):
        self.edges.append([op]+[round(coord,2) for point in pts for coord in point])
    def _moveTo(self,p):self.add("M",p)
    def _lineTo(self,p):self.add("L",p)
    def _qCurveToOne(self,p,q):self.add("Q",p,q)
    def _curveToOne(self,p,q,r):self.add("C",p,q,r)
    def _closePath(self):self.add("Z")
symbols=string.ascii_letters+string.digits+" ./–-+:=!&<>#%$"
symbols+="帅将士仕象相马车炮兵卒楚河漢界汉帥將馬砲兵一二三四五六七八九十楼下见红黑金玉满堂双龍龙海天地平安茶南洋茶室街坊百年好合大吉昌福星狮城新加坡赤道东南西北春夏秋冬鱼尾猫夜风顺发小吃海鲜面档营业中咖啡市场超巴士站开门旅店酒店洗衣出口入口修理工作室影院来乐园舞放映机热珠江速里高空公寓售票岛号店层组屋游泳社团联赛榴莲歌月正美食好时光永记烧腊饭海南鸡汤生鲜冰豆花点心旺兴药房花书局车行游戏厅酒店码头警察署消防队城镇社区服务中心华艺术照相坊布行医馆胡姬花便利"
result={}
for c in sorted(set(symbols)):
    if ord(c) in cmap:
        g=glyphs[cmap[ord(c)]]
        p=PathPen()
        g.draw(p)
        result[c]=[g.width,p.edges]
(work/'Glyphs.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(result),'glyphs')
