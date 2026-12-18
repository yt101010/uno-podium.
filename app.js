/* UNO PODIUM - ücretsiz demo. Online mod: Supabase Realtime Broadcast.
   Oda sahibi oyunun sunucusu gibi davranır; oda sahibi ayrılırsa maç sona erer. */
const SUPABASE_URL = "SUPABASE_URL_BURAYA";
const SUPABASE_ANON_KEY = "SUPABASE_ANON_KEY_BURAYA";
const COLORS = ["red","blue","green","yellow"];
const $ = id => document.getElementById(id);
const supabaseReady = SUPABASE_URL.startsWith("https://") && !SUPABASE_ANON_KEY.includes("BURAYA") && window.supabase;
let client = supabaseReady ? window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY) : null;
const playerId = (()=>{let id=localStorage.getItem("up_player_id");if(!id){id=crypto.randomUUID();localStorage.setItem("up_player_id",id)}return id})();
let state=null, channel=null, isHost=false, mode="offline", myName="", myHand=[], pendingWild=null, lastActionAt=0, botTimer=null;

function msg(t){$("lobbyMessage").textContent=t}
function gameMsg(t){$("gameMessage").textContent=t}
function setConnection(t){$("connectionLabel").textContent=t}
function showLobby(){ $("lobby").classList.remove("hidden");$("game").classList.add("hidden");$("colorModal").classList.add("hidden");$("resultModal").classList.add("hidden")}
function showGame(){ $("lobby").classList.add("hidden");$("game").classList.remove("hidden")}
function nameValue(){return ($("playerName").value.trim()||"Oyuncu").slice(0,16)}
function code(){return Math.random().toString(36).slice(2,7).toUpperCase()}
function makeDeck(){let d=[];for(const c of COLORS){d.push({color:c,value:"0"});for(let n=1;n<=9;n++){d.push({color:c,value:String(n)},{color:c,value:String(n)})}for(let v of ["skip","reverse","+2"]){d.push({color:c,value:v},{color:c,value:v})}}for(let i=0;i<4;i++){d.push({color:"wild",value:"wild"},{color:"wild",value:"+4"})}return shuffle(d)}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function freshGame(players){let deck=makeDeck();let hands=players.map(()=>deck.splice(0,7));let first=deck.shift();while(first.color==="wild"){deck.push(first);first=deck.shift()}return {players,hands,deck,discard:[first],turn:0,direction:1,activeColor:first.color,drawn:false,unoPending:null,started:true,winner:null}}
function setState(s){state=s;render();if(mode==="online"&&isHost)broadcast({type:"state",state})}
function broadcast(payload){if(channel)channel.send({type:"broadcast",event:"game",payload})}
function initPlayers(includeBots){let players=[{id:playerId,name:myName,bot:false}];if(includeBots){for(let i=1;i<4;i++)players.push({id:"bot"+i,name:["PixelBot","CardBot","LuckyBot"][i-1],bot:true})}return players}
async function startOffline(){mode="offline";isHost=true;myName=nameValue();state=freshGame(initPlayers(true));$("roomLabel").textContent="BOT MAÇI";$("copyRoomBtn").classList.add("hidden");showGame();setConnection("Çevrimdışı oyun");setState(state)}
async function createOnline(){if(!client){msg("Önce README dosyasındaki ücretsiz Supabase kurulumunu tamamla.");return}myName=nameValue();mode="online";isHost=true;const room=code();$("roomLabel").textContent="ODA: "+room;$("copyRoomBtn").classList.remove("hidden");$("copyRoomBtn").dataset.code=room;state=freshGame([{id:playerId,name:myName,bot:false}]);await connectRoom(room);if(!channel)return;setState(state);showGame();setConnection("Online • Oda sahibi");gameMsg("Oda hazır! Arkadaşlarına oda kodunu gönder.");}
async function joinOnline(){if(!client){msg("Online oyun için önce README dosyasındaki Supabase ayarlarını yap.");return}let room=$("roomCodeInput").value.trim().toUpperCase();if(room.length!==5){msg("5 karakterli oda kodunu gir.");return}myName=nameValue();mode="online";isHost=false;$("roomLabel").textContent="ODA: "+room;$("copyRoomBtn").classList.add("hidden");await connectRoom(room);if(!channel)return;showGame();setConnection("Online • Bağlanıyor");gameMsg("Oda sahibinden oyun bilgisi bekleniyor...");}
async function connectRoom(room){if(channel){await client.removeChannel(channel);channel=null}channel=client.channel("uno-podium-"+room,{config:{broadcast:{self:false}}});channel.on("broadcast",{event:"game"},({payload})=>handleNetwork(payload));const status=await channel.subscribe(s=>{if(s==="SUBSCRIBED"){setConnection("Online • Bağlandı");if(!isHost)broadcast({type:"join",player:{id:playerId,name:myName}})}if(s==="CHANNEL_ERROR"||s==="TIMED_OUT"){gameMsg("Bağlantı hatası. Oda kodunu ve Supabase ayarlarını kontrol et.")}});if(status==="CHANNEL_ERROR"){channel=null;msg("Odaya bağlanılamadı.");}}
function handleNetwork(p){if(!p)return;if(isHost){if(p.type==="join"){if(state.players.some(x=>x.id===p.player.id))return;if(state.players.length>=4){broadcast({type:"notice",text:"Oda dolu."});return}state.players.push({...p.player,bot:false});state.hands.push(state.deck.splice(0,7));setState(state);gameMsg(p.player.name+" masaya katıldı.");}else if(p.type==="action"&&p.playerId!==playerId){applyAction(p.action,p.playerId)}}
else{if(p.type==="state"){state=p.state;render()}if(p.type==="notice")gameMsg(p.text);if(p.type==="host-left"){gameMsg("Oda sahibi ayrıldı. Bu maç sona erdi.");setConnection("Bağlantı kesildi")}}}
function current(){return state?.players[state.turn]}
function nextTurn(){state.turn=(state.turn+state.direction+state.players.length)%state.players.length;state.drawn=false;state.unoPending=null}
function top(){return state.discard[state.discard.length-1]}
function canPlay(card){let t=top();return card.color==="wild"||card.color===state.activeColor||card.value===t.value}
function playLocal(index,color){if(!state||state.winner)return;const player=current();if(player.id!==playerId){gameMsg("Sıra sende değil.");return}const card=state.hands[state.turn][index];if(!card||!canPlay(card)){gameMsg("Bu kartı şu anda oynayamazsın.");return}if(card.color==="wild"&&!color){pendingWild=index;$("colorModal").classList.remove("hidden");return}const action={kind:"play",index,color};perform(action)}
function perform(action){if(mode==="online"&&!isHost){broadcast({type:"action",playerId,action});return}applyAction(action,playerId)}
function applyAction(action,actorId){if(!state||state.winner)return;let idx=state.players.findIndex(p=>p.id===actorId);if(idx<0||idx!==state.turn)return;const hand=state.hands[idx];if(action.kind==="draw"){if(state.drawn){gameMsg("Bu tur zaten kart çektin.");return}let c=state.deck.pop();if(!c){state.deck=shuffle(state.discard.splice(0,state.discard.length-1));c=state.deck.pop()}if(c)hand.push(c);state.drawn=true;gameMsg(state.players[idx].name+" kart çekti.");}
if(action.kind==="play"){const card=hand[action.index];if(!card||!canPlay(card))return;if(card.color==="wild"&&!COLORS.includes(action.color))return;hand.splice(action.index,1);state.discard.push(card);state.activeColor=card.color==="wild"?action.color:card.color;state.drawn=false;
if(hand.length===0){state.winner=state.players[idx].name;finish();return}
if(hand.length===1){state.unoPending=state.players[idx].id;gameMsg(state.players[idx].name+" UNO demeli!")}
if(card.value==="skip"){nextTurn()}else if(card.value==="reverse"){state.direction*=-1;if(state.players.length===2)nextTurn();else nextTurn()}else if(card.value==="+2"){let target=(state.turn+state.direction+state.players.length)%state.players.length;drawMany(target,2);nextTurn()}else if(card.value==="+4"){let target=(state.turn+state.direction+state.players.length)%state.players.length;drawMany(target,4);nextTurn()}else nextTurn();
}
if(action.kind==="uno"){if(state.unoPending===actorId){state.unoPending=null;gameMsg("UNO! Son kartını oynayabilecek.");}else return}
if(action.kind==="catch"){if(state.unoPending&&state.unoPending!==actorId){let offender=state.players.findIndex(p=>p.id===state.unoPending);drawMany(offender,2);state.unoPending=null;gameMsg(state.players[idx].name+" UNO demeyeni yakaladı!");}else return}
setState(state);if(mode==="offline")scheduleBots();else if(isHost)scheduleBots();}
function drawMany(i,n){for(let k=0;k<n;k++){if(!state.deck.length)state.deck=shuffle(state.discard.splice(0,state.discard.length-1));let c=state.deck.pop();if(c)state.hands[i].push(c)}}
function finish(){render();$("resultTitle").textContent=state.winner+" kazandı!";$("resultText").textContent="Harika oyun! Yeni bir el başlatabilirsin.";$("resultModal").classList.remove("hidden");if(mode==="online"&&isHost)broadcast({type:"state",state})}
function scheduleBots(){clearTimeout(botTimer);if(!state||state.winner||mode!=="offline")return;let p=current();if(!p?.bot)return;botTimer=setTimeout(()=>{let hand=state.hands[state.turn],legal=hand.map((c,i)=>({c,i})).filter(x=>canPlay(x.c));if(legal.length){let x=legal[Math.floor(Math.random()*legal.length)];applyAction({kind:"play",index:x.i,color:x.c.color==="wild"?COLORS[Math.floor(Math.random()*4)]:undefined},p.id)}else{applyAction({kind:"draw"},p.id);if(state.drawn){let h=state.hands[state.turn],i=h.findIndex(c=>canPlay(c));if(i>=0)applyAction({kind:"play",index:i,color:h[i].color==="wild"?COLORS[Math.floor(Math.random()*4)]:undefined},p.id);else nextTurn(),setState(state),scheduleBots()}}},850)}
function cardLabel(c){return ({skip:"⊘",reverse:"↻","+2":"+2","+4":"+4",wild:"★"})[c.value]||c.value}
function makeCard(c,click,disabled=false){let b=document.createElement("button");b.className="card "+(c.color==="wild"?"wild":c.color);b.innerHTML="<span>"+cardLabel(c)+"</span>";b.disabled=disabled;if(click)b.addEventListener("click",click);return b}
function render(){if(!state)return;let me=state.players.findIndex(p=>p.id===playerId);myHand=me>=0?state.hands[me]:[];let others=$("opponents");others.innerHTML="";state.players.forEach((p,i)=>{if(i===me)return;let el=document.createElement("div");el.className="opponent"+(i===state.turn?" active":"");el.innerHTML='<div class="avatar">'+p.name.slice(0,1).toUpperCase()+'</div><b></b><small></small>';el.querySelector("b").textContent=p.name;el.querySelector("small").textContent=state.hands[i].length+" kart";others.append(el)});
$("discardPile").innerHTML="";$("discardPile").append(makeCard({...top(),color:top().color==="wild"?"wild":top().color},null,true));$("directionIndicator").textContent=state.direction===1?"↻":"↺";$("turnLabel").textContent="Sıra: "+(current()?.name||"—");$("deckCount").textContent="Deste: "+state.deck.length;$("handTitle").textContent="Kartların ("+myHand.length+")";
let handEl=$("myHand");handEl.innerHTML="";myHand.forEach((c,i)=>handEl.append(makeCard(c,()=>playLocal(i),current()?.id!==playerId)));
$("drawBtn").disabled=current()?.id!==playerId||state.drawn;$("drawBtn").style.opacity=$("drawBtn").disabled?".55":"1";
$("unoBtn").onclick=()=>{if(mode==="online"&&!isHost)broadcast({type:"action",playerId,action:{kind:"uno"}});else applyAction({kind:"uno"},playerId)};
if(state.unoPending&&state.unoPending!==playerId){$("unoBtn").textContent="YAKALA!";$("unoBtn").onclick=()=>{if(mode==="online"&&!isHost)broadcast({type:"action",playerId,action:{kind:"catch"}});else applyAction({kind:"catch"},playerId)}}else $("unoBtn").textContent="UNO!";
if(state.winner)finish()}
$("drawBtn").addEventListener("click",()=>perform({kind:"draw"}));
document.querySelectorAll(".color-choice").forEach(b=>b.addEventListener("click",()=>{$("colorModal").classList.add("hidden");if(pendingWild!==null){playLocal(pendingWild,b.dataset.color);pendingWild=null}}));
$("createRoomBtn").onclick=createOnline;$("joinRoomBtn").onclick=joinOnline;$("quickGameBtn").onclick=startOffline;
$("copyRoomBtn").onclick=()=>navigator.clipboard.writeText($("copyRoomBtn").dataset.code).then(()=>gameMsg("Oda kodu kopyalandı!")).catch(()=>gameMsg("Oda kodu: "+$("copyRoomBtn").dataset.code));
$("leaveBtn").onclick=async()=>{if(channel){if(isHost)broadcast({type:"host-left"});await client.removeChannel(channel);channel=null}clearTimeout(botTimer);state=null;showLobby();setConnection("Çevrimdışı oyun hazır")};
$("newGameBtn").onclick=()=>{if(mode==="offline"){state=freshGame(initPlayers(true));$("resultModal").classList.add("hidden");setState(state)}else if(isHost){state=freshGame(state.players);$("resultModal").classList.add("hidden");setState(state)}else gameMsg("Yeni oyunu oda sahibi başlatabilir.")};
$("resultLobbyBtn").onclick=()=>$("leaveBtn").click();
$("roomCodeInput").addEventListener("input",e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""));
if(!client){setConnection("Online kurulum bekleniyor")}
