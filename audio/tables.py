"""puts the timings of freshly made sounds and music into the game's code (src/1-sound.js)"""
import json, os, re
here=os.path.dirname(os.path.abspath(__file__)); code=os.path.join(here,'..','src','1-sound.js'); s=open(code).read(); d=lambda v:json.dumps(v,separators=(',',':'))
def swap(s,name,rows): a=s.index(f"const {name} = {{"); b=s.index("\n};",a)+3; return s[:a]+f"const {name} = {{\n"+",\n".join(rows)+"\n};"+s[b:]
def track(k,t): return f"  {k}: {{ "+', '.join([f"bar: {t['bar']}, bars: {t['bars']}, steps: {t['steps']}, lanes: {d(t['lanes'])}"]+[f"{q}: {d(t[q])}" for q in ('intro','rise','hit') if q in t])+f",\n    chords: {d(t['chords'])} }}"
num=lambda v:int(v) if v==int(v) else v
sheet=os.path.join(here,'effects','table.json'); score=os.path.join(here,'music','table.json')
if os.path.exists(sheet): s=swap(s,'SHEET',[f"  {k}: {d([[num(v) for v in take] for take in takes])}" for k,takes in json.load(open(sheet)).items()])
if os.path.exists(score): s=swap(s,'SCORE',[track(k,t) for k,t in json.load(open(score)).items()])
open(code,'w').write(s)
