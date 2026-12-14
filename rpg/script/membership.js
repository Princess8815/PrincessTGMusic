// Reuse the site's membership and staff preview policies.
import {watchSelfMembership,selfMembership} from "../../script/staff-membership.js";
export class RpgMembership{
  constructor(){this.state=null;this.stop=watchSelfMembership(state=>{this.state=state;});}
  get tier(){return this.state?.ready===true&&globalThis.navigator?.onLine!==false?selfMembership(this.state).tier:"bubbles";}
  get paid(){return this.tier!=="bubbles";}
}
