// Reuse the site's membership and staff preview policies.
import {watchSelfMembership,selfMembership} from "../../script/staff-membership.js";
export class RpgMembership{
  constructor(){this.state=null;this.stop=watchSelfMembership(state=>{this.state=state;});}
  get paid(){return this.state?.ready===true&&selfMembership(this.state).status==="paid"&&navigator.onLine!==false;}
}
