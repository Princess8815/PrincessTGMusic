// Read-only access to the same Star Coin wallet used elsewhere on the site.
const isBalance=value=>Number.isSafeInteger(value)&&value>=0;
export function firestoreWalletReader(sdk,db) {
  return async uid=>{
    const snapshot=await sdk.getDocFromServer(sdk.doc(db,"users",uid,"wallets","starCoins"));
    if(!snapshot.exists())return 0;
    const balance=snapshot.data().balance;
    if(!isBalance(balance))throw Error("Star Coin balance could not be verified.");
    return balance;
  };
}
export async function readCivilisationWallet(fetchShopState,readBalance){
  try {
    const state=await fetchShopState();
    if(!isBalance(state?.balance)||!state?.meta)throw Object.assign(Error("Invalid shop response."),{status:503});
    return {...state,available:true};
  } catch(error){
    // An unavailable shop does not have authority to make purchases. Its outage
    // also should not conceal a readable balance or masquerade as a zero balance.
    const unavailable=error instanceof TypeError||error?.name==="TimeoutError"||
      error?.status===404||error?.status>=500;
    if(!unavailable)throw error;
    const status="The item shop server is offline. Purchases and item use are unavailable.";
    try{
      const balance=await readBalance();
      return {balance:isBalance(balance)?balance:null,available:false,status};
    }catch{return {balance:null,available:false,status};}
  }
}
