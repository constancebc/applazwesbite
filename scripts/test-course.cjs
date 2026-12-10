const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const configPath = require.resolve('../private/course-access.json');
const salt = 'test-only-salt';
const password = 'test-only-password';
const token = crypto.createHmac('sha256',password).update(salt+':course-session').digest('base64url');
require(configPath);
require.cache[configPath].exports = {salt,passwordHash:crypto.scryptSync(password,salt,64).toString('hex'),tokenHash:crypto.createHash('sha256').update(token).digest('hex')};
const contentPath=require.resolve('../private/course-content.json');
require(contentPath);
const fixtureModules=Array.from({length:5},(_,mi)=>({title:'Module '+(mi+1),intro:'Introduction',lessons:Array.from({length:3},(_,li)=>({slug:'lesson-'+mi+'-'+li,title:'Lesson '+mi+' '+li,time:'10 min',body:'<p>Protected lesson content.</p>',task:'Build something.',check:'It works.'}))}));
const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',Buffer.from(token,'base64url'),iv);
const data=Buffer.concat([cipher.update(JSON.stringify(fixtureModules)),cipher.final()]);
require.cache[contentPath].exports={iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')};
const handler=require('../api/course.js');
async function request(options={}){
 const req={method:'GET',url:'/calledtocode/classroom',headers:{host:'example.test'},...options};
 if(req.method==='POST'){req.headers.cookie=(req.headers.cookie?req.headers.cookie+'; ':'')+'__Host-calledtocode-csrf='+('a'.repeat(64));req.body={csrf:'a'.repeat(64),...req.body};}
 const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(body=''){this.body=body;}};
 await handler(req,res);return res;
}
(async()=>{
 const guest=await request();assert.match(guest.body,/Course password/);assert.doesNotMatch(guest.body,/Meet data, functions/);assert.equal(guest.headers['cache-control'],'private, no-store, max-age=0');
 const direct=await request({url:'/api/course?lesson=javascript-basics'});assert.doesNotMatch(direct.body,/const prompts/);
 const forged=await request({headers:{host:'example.test',cookie:'__Host-calledtocode=fake'}});assert.match(forged.body,/Course password/);
 const cross=await request({method:'POST',body:{action:'login',password},headers:{host:'example.test',origin:'https://evil.test'}});assert.equal(cross.statusCode,403);
 const bad=await request({method:'POST',body:{action:'login',password:'wrong'},headers:{host:'example.test',origin:'https://example.test'}});assert.equal(bad.statusCode,401);
 const missingCsrf=await request({method:'POST',body:{action:'login',password,csrf:'wrong'},headers:{host:'example.test',origin:'null'}});assert.equal(missingCsrf.statusCode,403);
 const inApp=await request({method:'POST',body:{action:'login',password},headers:{host:'example.test',origin:'null'}});assert.equal(inApp.statusCode,303);
 const good=await request({method:'POST',body:{action:'login',password},headers:{host:'example.test',origin:'https://example.test'}});assert.equal(good.statusCode,303);assert.match(good.headers['set-cookie'],/HttpOnly; Secure; SameSite=Strict/);
 const headers={host:'example.test',cookie:`__Host-calledtocode=${token}`};
 const modules=fixtureModules;
 for(const lesson of modules.flatMap(m=>m.lessons)){
  const page=await request({url:'/calledtocode/classroom?lesson='+lesson.slug,headers});assert.equal(page.statusCode,200);assert.ok(page.body.includes(lesson.title.replace(/&/g,'&amp;')));assert.match(page.body,/Mark lesson complete/);
  const js=page.body.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(js);
 }
 const download=await request({url:'/calledtocode/classroom?download=workbook',headers});assert.match(download.headers['content-disposition'],/attachment/);assert.match(download.body,/Module 5/);
 const missing=await request({url:'/calledtocode/classroom?lesson=not-real',headers});assert.equal(missing.statusCode,404);
 const logout=await request({method:'POST',body:{action:'logout'},headers:{...headers,origin:'https://example.test'}});assert.match(logout.headers['set-cookie'],/Max-Age=0/);
 assert.ok(!fs.readFileSync('dist/index.html','utf8').includes('/classroom'));assert.ok(!fs.readFileSync('dist/calledtocode.html','utf8').includes('/classroom'));
 assert.ok(!fs.existsSync('dist/private'));assert.ok(!fs.existsSync('dist/calledtocode/classroom.html'));
 console.log('Passed: guest/direct access blocked, wrong passwords, cross-origin login, valid login, signed-in access to all 15 lessons, script syntax, workbook, missing lesson, logout, and no public classroom listing.');
})().catch(e=>{console.error(e);process.exit(1);});
