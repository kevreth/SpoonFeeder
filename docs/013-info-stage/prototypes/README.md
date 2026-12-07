# Info stage prototypes

Throwaway prototypes written in the session that produced PRD-013, kept as reference for porting (TSK-013 T-006). They are not application code, are not built or tested, and use plain JavaScript and one Python build script.

| File | What it is | Owner review |
|---|---|---|
| `bighistory-timeline.html` | Big History timeline, one self-contained page including the engine | Approved |
| `engine.js`, `lib.js` | The shared engine (eased scalars, timers, reduced motion) and the drawing helpers | n/a |
| `cosmo.js` | Cosmological-era stage | Not yet reviewed |
| `docker.js` | Docker stage | Not yet reviewed |
| `bash.js` | Bash stage | Not yet reviewed |
| `jsdemo.js` | JavaScript stage | Not yet reviewed |
| `build.py` | Assembles a page from the engine and a stage file | n/a |

All were laid out for a landscape laptop and have not been seen on a phone, so none shows the responsive contract in PRD-013. The ports are TypeScript (`src/courses/history/stage.*.ts`) and follow the PRD, not these files.
