// Reads the existing password from a hidden prompt; generates and prints a new one.
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
if(!process.stdin.isTTY){console.error('Run this script in an interactive terminal.');process.exit(1);}
process.stdout.write('Current course password (hidden): ');process.stdin.setRawMode(true);process.stdin.resume();let current='';
process.stdin.on('data',chunk=>{for(const c of chunk.toString()){if(c==='\u0003')process.exit(1);if(c==='\r'||c==='\n'){process.stdin.setRawMode(false);process.stdin.pause();process.stdout.write('\n');try{rotate(current);}catch{console.error('Password did not match or course could not be decrypted. No files changed.');process.exitCode=1;}return;}if(c==='\u007f')current=current.slice(0,-1);else current+=c;}});
function rotate(current){
 const dir=path.join(__dirname,'../private');const old=JSON.parse(fs.readFileSync(path.join(dir,'course-access.json')));const content=JSON.parse(fs.readFileSync(path.join(dir,'course-content.json')));
 if(crypto.scryptSync(current,old.salt,64).toString('hex')!==old.passwordHash)throw Error();
 const key=crypto.createHmac('sha256',current).update(old.salt+':course-session').digest();const decipher=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(content.iv,'base64'));decipher.setAuthTag(Buffer.from(content.tag,'base64'));const plain=Buffer.concat([decipher.update(Buffer.from(content.data,'base64')),decipher.final()]);
 const password=crypto.randomBytes(18).toString('base64url'),salt=crypto.randomBytes(24).toString('hex');const newKey=crypto.createHmac('sha256',password).update(salt+':course-session').digest();const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',newKey,iv);const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
 fs.writeFileSync(path.join(dir,'course-content.json'),JSON.stringify({iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:encrypted.toString('base64')})+'\n');
 fs.writeFileSync(path.join(dir,'course-access.json'),JSON.stringify({salt,passwordHash:crypto.scryptSync(password,salt,64).toString('hex'),tokenHash:crypto.createHash('sha256').update(newKey.toString('base64url')).digest('hex')},null,2)+'\n');
 console.log('New course password (save privately): '+password);console.log('Commit both private JSON files and deploy to activate. Previous passwords and sessions will stop working.');
}
