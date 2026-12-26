import subprocess,os
os.makedirs('/content/b',exist_ok=True); subprocess.run('tar xzf /content/nuv.tgz -C /content/b && sed -i "s/\r$//" /content/b/tarefa.sh',shell=True,check=True)
n=os.environ['QUAL']; p=subprocess.Popen(['bash','/content/b/tarefa.sh',n,'/content/s'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
for l in p.stdout: print(l.rstrip()[:200],flush=True)
p.wait(); subprocess.run('cd /content && tar czf s.tgz s && ls -la s.tgz && nproc',shell=True); print('FIM',p.returncode,flush=True)
