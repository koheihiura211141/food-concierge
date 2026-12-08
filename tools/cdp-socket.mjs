// Dependency-free WebSocket transport for the local Chrome regression harness.
import http from 'node:http';
import {randomBytes} from 'node:crypto';
export class WebSocket {
 constructor(address){
  this.listeners=new Map();this.buffer=Buffer.alloc(0);this.fragments=[];
  const url=new URL(address),request=http.request({hostname:url.hostname,port:url.port,path:url.pathname+url.search,headers:{Connection:'Upgrade',Upgrade:'websocket','Sec-WebSocket-Version':'13','Sec-WebSocket-Key':randomBytes(16).toString('base64')}});
  request.on('upgrade',(_,socket,head)=>{this.socket=socket;socket.on('data',data=>this.receive(data));socket.on('error',e=>this.emit('error',e));this.emit('open',{});if(head.length)this.receive(head)});request.on('error',e=>this.emit('error',e));request.end();
 }
 addEventListener(name,callback,options={}){const list=this.listeners.get(name)??[];list.push({callback,once:options.once});this.listeners.set(name,list)}
 emit(name,event){const list=this.listeners.get(name)??[];this.listeners.set(name,list.filter(x=>!x.once));for(const {callback} of list)callback(event)}
 receive(data){
  this.buffer=Buffer.concat([this.buffer,data]);
  while(this.buffer.length>=2){const b=this.buffer,opcode=b[0]&15,fin=Boolean(b[0]&128),masked=Boolean(b[1]&128);let length=b[1]&127,offset=2;if(length===126){if(b.length<4)return;length=b.readUInt16BE(2);offset=4}else if(length===127){if(b.length<10)return;length=Number(b.readBigUInt64BE(2));offset=10}const maskOffset=offset;if(masked)offset+=4;if(b.length<offset+length)return;const payload=Buffer.from(b.subarray(offset,offset+length));if(masked)for(let i=0;i<length;i++)payload[i]^=b[maskOffset+i%4];this.buffer=b.subarray(offset+length);if(opcode===8){this.close();return}if(opcode===1||opcode===0){this.fragments.push(payload);if(fin){this.emit('message',{data:Buffer.concat(this.fragments).toString()});this.fragments=[]}}}
 }
 send(value){const data=Buffer.from(value),mask=randomBytes(4),size=data.length<126?2:data.length<65536?4:10,header=Buffer.alloc(size);header[0]=129;header[1]=128|(size===2?data.length:size===4?126:127);if(size===4)header.writeUInt16BE(data.length,2);if(size===10)header.writeBigUInt64BE(BigInt(data.length),2);const payload=Buffer.from(data);for(let i=0;i<payload.length;i++)payload[i]^=mask[i%4];this.socket.write(Buffer.concat([header,mask,payload]))}
 close(){this.socket?.destroy()}
}
