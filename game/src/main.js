import { Game } from './game.js';
const query=new URLSearchParams(window.location.search);
const value=Number(query.get('seed')??1);
const game=new Game(document.getElementById('flight'),{seed:Number.isFinite(value)?value:1,shot:query.get('shot')});
// A small inspection handle also allows replaying flight states during local QA.
window.kestrel=game;
window.addEventListener('error',event=>{game.error=String(event.message);});
game.start();
