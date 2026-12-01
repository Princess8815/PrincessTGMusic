
const dreams = ["freedom"];
let failures = 0;
let courage = true;
let phoenix = null;

const sky = document.createElement("div");
document.body.append(sky);
sky.style.cssText = "position:fixed;inset:0;background:radial-gradient(circle,#371044,#05000d);overflow:hidden;display:grid;place-items:center";

const fire = document.createElement("div");
sky.append(fire);
fire.textContent = "🐦‍🔥";
fire.style.cssText = "font-size:180px;filter:drop-shadow(0 0 45px orange);z-index:2";

const ring = document.createElement("div");
sky.append(ring);
ring.style.cssText = "position:absolute;width:320px;height:320px;border:8px solid orange;border-radius:50%;box-shadow:0 0 80px orangered,inset 0 0 70px gold";

const sparks = [];
for (let i = 0; i < 60; i++) {
  const spark = document.createElement("span");
  sky.append(spark);
  spark.textContent = "✦";
  spark.style.cssText = "position:absolute;color:gold;text-shadow:0 0 15px orange";
  sparks.push(spark);
}

function rise(time) {
  failures++;
  courage = failures > 0;
  phoenix = courage ? "reborn" : null;
  fire.style.transform = `translateY(${Math.sin(time / 700) * 45}px) scale(${1 + Math.sin(time / 300) * .08})`;
  ring.style.transform = `rotate(${time / 20}deg) scale(${1 + Math.sin(time / 500) * .1})`;
  sparks.forEach((spark, i) => {
    const angle = i * 6 + time / 900;
    const radius = 170 + Math.sin(time / 400 + i) * 90;
    spark.style.transform = `translate(${Math.cos(angle) * radius}px,${Math.sin(angle) * radius}px)`;
  });
  if (phoenix === "reborn") requestAnimationFrame(rise);
}

requestAnimationFrame(rise);
