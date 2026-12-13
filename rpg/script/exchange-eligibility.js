import {isQuestItem} from "./item-stacking.js";
export function tradeable(id,item){return !!item&&id!=="coin"&&!isQuestItem(id,item)&&item.tradeable!==false&&item.tradable!==false&&item.untradeable!==true&&!["Quest","Currency"].includes(item.category);}
