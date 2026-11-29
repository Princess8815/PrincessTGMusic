export const HOTBAR_SLOTS=10,INVENTORY_MAX=100,INVENTORY_PAGE=20;
export function inventoryPrice(slots){return Number.isInteger(slots)&&slots>=10&&slots<100&&slots%10===0?500*2**(slots/10-1):null;}
export const validCapacity=n=>Number.isInteger(n)&&n>=10&&n<=INVENTORY_MAX&&n%10===0;
