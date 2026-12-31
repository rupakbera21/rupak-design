# Rupak Bera • interactive UI/UX portfolio
31 Dec 2026. Resume from the last entry below. User wants very close motion and layout parity with https://dayeon.design/ using his face and design work. Implement independently. Preserve Perception. Target rupakbera21/rupak-design (user creating with README) and separate Vercel project rupak-design. Save each change, commit and deploy every runnable checkpoint, record immutable URLs and tests. Never assume a push or deployment succeeded.
## Plan and acceptance
- CP0 audit. Desktop 1200×800, white 20px frame, blue cloud field, fixed top bar, Inter Tight, six scattered 60px icons, head about 225px tall, bubble and typed intro, footer. Reference uses a layered avatar. Use original Rupak_Expressions.glb with 24 morphs in Three.js. Rupak_Animated.glb has the same set plus Expression Demo. Keep originals in Library.
- CP1 Home. Vite, clock in Kolkata, float and pointer response, loading and icon burst, select, drag within bounds, hover preview, double click, Enter, touch, cursor dust and pixel interaction. Verify desktop and phone.
- CP2 Navigation and templates. Fixed header, horizontal 520ms pushes and head glide, 600ms upward project entry, browser history. About scroll gaps around head, Works list and responsive detail, Contacts chat. Compare against reference screenshots. Test reduced motion, back and keyboard.
- CP3 Awaiting user. Six final projects with name, logo, screenshots, link, role, year and short design story each. Public email, preferred links, resume, bio and availability. Replace demos, connect contact, verify actual delivery only with permission. Recheck motion and touch on real devices.
## Run
npm ci then npm run dev. npm run build outputs dist. Read this file first, then inspect git log and deployment status. Keep secrets outside client and repo.
## Log
CP0 completed. Project content and email deliberately deferred by Rupak. Track gaps honestly.

CP1 Home rendered in Chromium at 1200×800 and 390×800. Optimized Meshopt WebP head 1.69 MB. Six demos. Nav and study destinations pending CP2. Repository initialized by user.

CP1 GitHub c87b084a29b0f920967f3f88b61d1166f2285c49 deployed READY at https://rupak-design-m6iwf0kd8-rupak-bera-s-projects.vercel.app and verified HTML at https://rupak-design.vercel.app. Main auto-deploys. Repository https://github.com/rupakbera21/rupak-design
CP2 Four hash routes, six study layouts, slide transitions, scroll snap, chat-style GitHub contact. Local Chromium tested drag, double tap, keyboard Enter, Escape and all six routes. To repeat, install Python playwright and Chromium then run npm run build, npx vite preview --host 127.0.0.1 and python tests/smoke.py in another terminal. Main bundle 601 kB before gzip. Prefer testing on physical mobile hardware too.
Remaining differences include independent pupil movement, pixel ripple, precise gaps around About content, icon layout variants, simulated browser scrolling and contact delivery. Do not claim frame-perfect parity. Main.js contains the demo data and page functions, face.js contains the WebGL renderer, style.css controls layout. Keep CP3 pending until supplied content arrives.

CP2 15beb512bdd278b6992281e48bebf13053cfe89d Vercel READY https://rupak-design-lito1biz0-rupak-bera-s-projects.vercel.app. Local 1200×800 and 390×800 navigation and return checks passed.
CP2.1 Pixel rings on tap, four icon permutations per tab, drag position retained on return, quick look bounded horizontally, smaller Works gaps and sticky scrolling mock browser. Local production build and touch/keyboard/drag/six route smoke passed. The GLB has skin/hair, mouth, teeth and tongue materials, no separate pupil objects. Gaze currently follows head. Still need fine matching of independent gaze, About text flow, timing, full reference comparisons and user content. Verify newest commit on Vercel before proceeding.

CP2.1 b416702ac7213156d874cd0822ebaeec16ea71af deployed but the live GLB was incomplete in CP1 through CP2.1. Never restore those model blobs. CP2.2 corrects upload truncation. Expected Git blob 78c13b5f55145e26ddea9e0d42e8afda3aaa499c, 1686088 bytes, SHA256 55b0958e7f7a880bfdc58124ad51427f50c418044e49e5d4f6372e65400a51e6. For future pushes preserve binary blob SHA and avoid oversized shell output. Check remote asset before signoff.

CP3 supersedes earlier numbering. Independent gaze rendered in gaze.js via an eye-local shader on the existing model. Checked production build with cursor left, middle and right at 1200×800. 6s idle, 3s float, 8s expression cycle, gentle 3 degree lean. Keep the optimized GLB unchanged. Content is deferred.

CP3 e077147 live at https://rupak-design-f12sxwmh9-rupak-bera-s-projects.vercel.app. CP4 implements 300ms wait, 2200ms loader, welcome, staggered spring reveal, typed intro, four layouts per breakpoint, rolling labels, mobile menu, Space preview, tap again to open. Reduced-motion touch and keyboard tests passed, including all six routes. Cached static morph poses in gaze renderer.

CP4 9026337 live at https://rupak-design-cot2b988i-rupak-bera-s-projects.vercel.app. Verified mobile 390×844 icon reveal, menu, right gaze. CP5 adds fluid cursor trail, grid ripple and face fragments, About text displacement and scroll settling, project tabs synced to scrolling, typing bubbles and clipboard-only draft. Built and checked 390 and 1200 layouts, simulated tap, keyboard, drag and all six destinations. No outbound email configured. Future work includes real content, real-device comparison, full reference parity and email integration.
