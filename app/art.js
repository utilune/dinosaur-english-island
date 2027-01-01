const pets = [
 {
  "name": "小向导",
  "x": 0.695,
  "y": 0.35,
  "size": 0.188
 },
 {
  "name": "霸王龙",
  "x": 0.697,
  "y": 0.35,
  "size": 0.19
 },
 {
  "name": "三角龙",
  "x": 0.749,
  "y": 0.45,
  "size": 0.15
 },
 {
  "name": "剑龙",
  "x": 0.818,
  "y": 0.37,
  "size": 0.14
 },
 {
  "name": "腕龙",
  "x": 0.83,
  "y": 0.263,
  "size": 0.105
 },
 {
  "name": "迅猛龙",
  "x": 0.81,
  "y": 0.35,
  "size": 0.14
 },
 {
  "name": "甲龙",
  "x": 0.809,
  "y": 0.41,
  "size": 0.15
 },
 {
  "name": "副栉龙",
  "x": 0.774,
  "y": 0.301,
  "size": 0.12
 },
 {
  "name": "双冠龙",
  "x": 0.72,
  "y": 0.375,
  "size": 0.17
 },
 {
  "name": "棘龙",
  "x": 0.76,
  "y": 0.343,
  "size": 0.15
 },
 {
  "name": "梁龙",
  "x": 0.864,
  "y": 0.254,
  "size": 0.106
 },
 {"name":"厚头龙"},
 {"name":"戟龙"},
 {"name":"食肉牛龙"},
 {"name":"禽龙"},
 {"name":"盔龙"},
 {"name":"镰刀龙"},
 {"name":"南方巨兽龙","artVersion":3},
 {"name":"偷蛋龙"},
 {"name":"钉状龙"},
 {"name":"角鼻龙"}
];
function dragon(id,pose=0){
  const version=pets[id].artVersion;
  return 'pet'+id+'-'+pose+'.webp'+(version?'?v='+version:'');
}
const foods = ["苹果","烤肉","嫩叶","胡萝卜","鱼","香蕉"];
