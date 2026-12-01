"use strict";
// Validate complete ten-pin scorecards independently of the browser's total.
function scoreGame(frames){
 if(!Array.isArray(frames)||frames.length!==10)throw Error("Ten frames required.");
 const rolls=[];
 for(let i=0;i<10;i++){
  const f=frames[i];if(!Array.isArray(f)||!f.length||f.some(n=>!Number.isInteger(n)||n<0||n>10))throw Error("Invalid pins.");
  const [a,b,c]=f;
  if(i<9){if(a===10?f.length!==1:f.length!==2||a+b>10)throw Error("Invalid frame.");}
  else{const bonus=a===10||a+b===10;if(f.length!==(bonus?3:2)||a!==10&&a+b>10||a===10&&b!==10&&b+c>10)throw Error("Invalid tenth frame.");}
  rolls.push(...f);
 }
 let total=0,j=0;for(let i=0;i<9;i++){const a=rolls[j],b=rolls[j+1];if(a===10){total+=10+b+rolls[j+2];j++;}else{total+=a+b+(a+b===10?rolls[j+2]:0);j+=2;}}
 return total+frames[9].reduce((a,b)=>a+b,0);
}
module.exports={scoreGame};
