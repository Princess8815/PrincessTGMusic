// Convert the current interaction hint into a compact, accessible action.
const actions=[
 [/^(Collect|Pick up)\b/i,"pickup","✋"],
 [/^(Chop|Break)\b/i,"chop","🪓"],
 [/^Mine\b/i,"mine","⛏"],
 [/^Hold to draw bow\b/i,"attack","🏹"],
 [/^(Attack|Fight|Test attack)\b/i,"attack","⚔"],
 [/^Talk\b/i,"talk","💬"],
 [/^Harvest\b/i,"harvest","🌾"],
 [/^(Water|Refill|Milk)\b/i,"water","💧"],
 [/^(Choose seeds|Plant|Till|Clear dead crop)\b/i,"plant","🌱"],
 [/^Tune\b/i,"radio","📻"],
 [/^Fish\b/i,"fish","🎣"],
 [/^Cook\b/i,"cook","🔥"],
 [/^Sleep\b/i,"sleep","🛏"],
 [/^(Enter|Leave|Exit|Go outside|Return|Back outside)\b/i,"enter","🚪"],
 [/^Read\b/i,"read","📜"],
 [/^(Browse|Buy|Sell|Shop)\b/i,"shop","🛒"],
 [/^Open\b/i,"open","📦"]
];
export function actionPresentation(hint,hidden=false,blocked=false,portal=false){
 if(hidden||blocked||!hint)return {active:false,kind:"idle",symbol:"",label:"No interaction available"};
 const text=String(hint);
 if(!text.startsWith("E · "))return {active:false,kind:"idle",symbol:"",label:text};
 const label=text.slice(4),found=portal?[null,"enter","🚪"]:actions.find(([pattern])=>pattern.test(label));
 return {active:true,kind:found?.[1]??"open",symbol:found?.[2]??"✋",label};
}
export function updateActionIndicator(button,action,key){
 const symbol=button.querySelector(".interact-symbol"),caption=button.querySelector(".interact-key");
 if(button.dataset.kind!==action.kind)button.dataset.kind=action.kind;
 if(button.disabled===action.active)button.disabled=!action.active;
 if(symbol.textContent!==action.symbol)symbol.textContent=action.symbol;
 if(caption.textContent!==key)caption.textContent=key;
 if(button.title!==action.label){button.title=action.label;button.setAttribute("aria-label",action.label);}
}
