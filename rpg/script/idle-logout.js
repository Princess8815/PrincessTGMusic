// Real elapsed time, not frames or accumulated simulation time.
export const RPG_IDLE_MS=10*60*1000;
export class IdleDeadline {
  constructor(clock=Date.now){this.clock=clock;this.until=null;this.expired=false;}
  start(){this.until=this.clock()+RPG_IDLE_MS;this.expired=false;}
  stop(){this.until=null;this.expired=false;}
  check(){if(this.until!==null&&this.clock()>=this.until)this.expired=true;return this.expired;}
  activity(){if(this.check())return false;if(this.until!==null)this.until=this.clock()+RPG_IDLE_MS;return true;}
}
export function installIdleLogout(game){
  const deadline=new IdleDeadline(), dialog=document.createElement("dialog"), message=document.createElement("p"), retry=document.createElement("button");
  dialog.setAttribute("aria-label","RPG session timed out");message.setAttribute("role","status");
  retry.type="button";retry.className="menu-button";retry.textContent="Retry save and exit";
  dialog.append(message,retry);document.body.append(dialog);
  dialog.addEventListener("cancel",event=>event.preventDefault());
  const notice=document.createElement("p");notice.setAttribute("role","status");notice.hidden=true;document.querySelector(".home").append(notice);
  let timer, busy=false;
  function schedule(ms){clearTimeout(timer);timer=setTimeout(wake,ms);}
  function finish(){
    clearTimeout(timer);deadline.stop();if(dialog.open)dialog.close();
  }
  async function exit(){
    if(busy||!game.active)return;
    busy=true;retry.hidden=true;message.textContent="RPG session timed out. Saving and returning to the main menu…";
    try{
      const result=await game.leave({idle:true});
      if(!game.active){
        finish();notice.textContent="Returned to the main menu after 10 minutes of inactivity. Your website account was not signed out.";notice.hidden=false;
      }else if(result==="waiting"){
        schedule(1000);
      }else{
        message.textContent="Your RPG session is locked. Your progress could not be saved yet.";retry.hidden=false;
      }
    }catch(error){
      console.error("RPG idle logout failed",error);
      message.textContent="Your RPG session is locked. Your progress could not be saved yet.";retry.hidden=false;
    }finally{busy=false;}
  }
  retry.onclick=()=>void exit();
  function check(){
    if(!game.active||deadline.until===null)return true;
    if(!deadline.check())return true;
    if(!dialog.open){
      game.saves?.stop();
      game.clearKeys();
      game.desktopMouse?.release();
      document.getElementById("rpg-tv-dialog")?.close();
      document.getElementById("rpg-computer-dialog")?.close();
      dialog.showModal();void exit();
    }else if(!busy&&retry.hidden)void exit();
    return false;
  }
  function activity(){
    if(!check())return false;
    if(deadline.until!==null&&!document.hidden){
      // A previously scheduled wake will re-check the extended deadline.
      if(!deadline.activity())return check();
    }
    return true;
  }
  function wake(){
    if(check()&&deadline.until!==null)schedule(Math.max(1,deadline.until-deadline.clock()));
  }
  function input(event){
    if(!event.isTrusted||!game.active||(event.target instanceof Node&&dialog.contains(event.target)))return;
    if(!check()){event.preventDefault();event.stopImmediatePropagation();return;}
    if((event.type==="keydown"&&event.repeat)||(event.type==="pointermove"&&event.pointerType==="mouse"&&!event.movementX&&!event.movementY))return;
    activity();
  }
  for(const type of ["keydown","pointerdown","pointermove","wheel","input","click"]){
    window.addEventListener(type,input,{capture:true,passive:false});
  }
  for(const event of ["focus","pageshow"])window.addEventListener(event,wake,true);
  window.addEventListener("online",wake);
  for(const event of ["visibilitychange","resume"])document.addEventListener(event,wake,true);
  return {
    start(){notice.hidden=true;deadline.start();wake();},
    stop:finish, activity, check, expired:()=>deadline.check()
  };
}
