// Classic browser Evony research base timings. Mayor Intelligence and item
// speedups remain separate from this baseline.
// Machinery's 2009 player table has the complete 40m, 80m, ... series:
// https://w.atwiki.jp/evony/pages/43.html
// Construction's 16h (6), 64h (8), and 256h (10) all establish the 30m
// doubling baseline. Intermediate recorded times fit under that baseline
// and were likely timed after Intelligence bonuses:
// https://w.atwiki.jp/evony/pages/41.html
// Age II player tables give complete doubling progressions for these three:
// https://evony-age2.blogspot.com/search/label/Intermediate%20Guide
const BASE_SECONDS=Object.freeze({construction:30*60,machinery:40*60,militaryScience:15*60,militaryTradition:20*60,archery:40*60});
export function classicResearchSeconds(id,target){
  if(!Object.hasOwn(BASE_SECONDS,id)||!Number.isSafeInteger(target)||target<1||target>10)return null;
  return BASE_SECONDS[id]*2**(target-1);
}
