const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

const wss = new WebSocket.Server({ port: 8080 });

let players = {};
let queue = [];
let games = {};

function createGame(p1, p2){
  const id = uuidv4();

  games[id] = {
    players: [p1, p2],
    state: {
      hunters: ["C1","C5"],
      blockers: {B2:4,B4:4,D2:4,D4:4}
    },
    turn: "hunter"
  };

  players[p1].game = id;
  players[p2].game = id;

  send(p1, {type:"start", game:games[id]});
  send(p2, {type:"start", game:games[id]});
}

function send(id, msg){
  players[id].ws.send(JSON.stringify(msg));
}

wss.on('connection', ws => {
  const id = uuidv4();
  players[id] = {ws, rating:1200};

  ws.on('message', msg => {
    let data = JSON.parse(msg);

    if(data.type === "queue"){
      queue.push(id);
      if(queue.length >= 2){
        createGame(queue.shift(), queue.shift());
      }
    }

    if(data.type === "move"){
      let game = games[players[id].game];
      game.state = data.state;
      game.turn = data.turn;

      game.players.forEach(p => {
        if(p !== id) send(p, data);
      });
    }
  });

  ws.on('close', () => {
    delete players[id];
  });
});

console.log("Server running on ws://localhost:8080");
