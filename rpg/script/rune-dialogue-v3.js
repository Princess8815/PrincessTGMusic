const p=(text,delivery="")=>["player",text,delivery],v=(text,delivery="")=>["vey",text,delivery],e=(text,delivery="")=>["elowen",text,delivery],s=text=>["action",text,""];
export const RUNE_SCRIPT=Object.freeze({
 tablet:[p("Around the maze the ball will fall. Get it to the center to unlock them all.","[thoughtful]")],
 begin:[p("What maze? Maybe I should look around a little more.","[confused] [pause]")],
 examine:[p("A piece is broken. Maybe Vey knows what this is.","[curious]"),s("You lift the broken spindle out of the focus.")],
 find:[p("Hey, Vey. I found this in the ruins. It looks magical. Can you tell me about it?"),s("Vey turns the piece over and studies the break."),v("I haven’t seen this before, but I bet the librarian has.","[thoughtful]")],
 library:[p("Hey, I’m wondering if you have any books that can help me fix this."),e("Hmm, I’m not sure. Let me see it.","[thoughtful]"),s("Elowen takes a narrow book down from the shelf."),e("You know what? I might have seen this. Here, take this book to Vey. But make sure Vey returns it this time.","[brightens] [pause]")],
 book:[p("I brought a book the librarian says might help."),v("Hmm, let’s look. Nope, that’s not it. Ah, here it is! Okay, so it needs enchanted wood, fletched into this shape.","[thoughtful] [pause]"),p("Enchanted wood?","[puzzled]"),v("There’s an enchantment here. Just bring me one log.")],
 wood:[p("Here’s the wood."),v("Okay, one second.","[focused]"),s("A thin line of light runs along the grain and sinks into the wood."),v("And there. Now all you need to do is fletch it, and it’ll be good as new.","[pleased]")],
 fit:[s("The socket is the same shape as the new spindle.")],
 reveal:[p("Hmm, there seems to be a scroll and a strange device inside.","[curious] [pause]")],
 scroll:[p("I found these two things. What are they?"),v("Well, this is a scroll that teleports someone. But I don’t know where to.","[thoughtful] [pause]"),p("Can you still teleport me without knowing where it goes?"),v("Yes, but it could be dangerous, so be prepared.","[cautious]"),p("I will. But what about the other thing?"),v("I saw it in that book. I think it’s called a locator."),p("A locator for what?","[curious]"),v("We’ll find out. Are you ready to go?","[pause]")],
 ready:[v("Are you ready to go?")],
 essence:[p("I found this essence."),v("I think it has something to do with this locator.","[intrigued]"),p("Oh, you fixed it?","[surprised]"),v("Yeah. Take this and the essence. See where it points you.","[warmly]"),s("Vey hands you the repaired locator. Its needle swings and holds.")],
 finish:[p("It took me to an altar. I was able to craft these.","[excited]"),v("That’s fascinating. If you ever need to go there to get more Rune Essence, let me know.","[delighted] [pause]")]
});
export const runeClipId=(scene,index,actor,voice)=>"rewrite-rune-"+scene+"-"+(index+1)+(actor==="player"?"-"+voice:"");
export function runeRecordingManifest(){
 return Object.entries(RUNE_SCRIPT).flatMap(([scene,lines])=>lines.flatMap(([actor,text,delivery],index)=>actor==="action"?[]:(actor==="player"?["princess","masculine","neutral"]:[null]).map(variant=>{
  const id=runeClipId(scene,index,actor,variant);
  const script=delivery.replaceAll(" [pause]","").replace("[pause]","").trim();
  // Keep stage directions in the recording prompt only. Pauses belong at a sentence break.
  const spoken=delivery.includes("[pause]")?(/([.!?]) (\S)/.test(text)?text.replace(/([.!?]) (\S)/,"$1 [pause] $2"):text+" [pause]"):text;
  return {id,actor,variant,text,script:[script,spoken].filter(Boolean).join(" ")};
 })));
}
