export const canPlayRpg=user=>!!user?.uid&&!user.isAnonymous&&user.emailVerified===true;
export function rpgEmailAccessError(user){
 const signedIn=!!user?.uid&&!user.isAnonymous;
 const message=signedIn?"Confirm your email before playing Axolotl RPG. Open the confirmation link in your inbox, then try again.":"Sign in with a confirmed email to play Axolotl RPG.";
 return Object.assign(new Error(message),{code:signedIn?"rpg/email-unconfirmed":"rpg/sign-in-required"});
}
export async function requireRpgEmail(auth){
 await auth.authStateReady();
 let user=auth.currentUser;
 if(user?.uid&&!user.isAnonymous&&!user.emailVerified){
  const checking=user;
  try{await checking.reload();if(auth.currentUser?.uid===checking.uid&&auth.currentUser.emailVerified)await auth.currentUser.getIdToken(true);}catch{/* Do not grant access if verification cannot be refreshed. */}
  user=auth.currentUser;
  if(user?.uid!==checking.uid)throw Error("Your account changed. Try again.");
 }
 if(!canPlayRpg(user))throw rpgEmailAccessError(user);
 let token=await user.getIdTokenResult();
 if(token.claims.email_verified!==true&&auth.currentUser?.uid===user.uid)token=await user.getIdTokenResult(true);
 if(auth.currentUser?.uid!==user.uid)throw Error("Your account changed. Try again.");
 if(token.claims.email_verified!==true)throw rpgEmailAccessError(user);
 return user;
}
