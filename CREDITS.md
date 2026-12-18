# المصادر والرخص

- Retro town models: https://github.com/kayquer/retro-town-buildings-low-poly-3d (CC0 1.0)
- Three.js 0.170.0: https://threejs.org (MIT)
- Swat character (Swat.fbx): https://www.mixamo.com (Adobe terms; do not publish the raw file in a public repo)
- Animations (anim/*.fbx: Spat In Face, Pulled From Seat): https://www.mixamo.com (same terms as the character)
- anim/rifle/*.fbx (Mixamo Slim Shooter Pack + Rifle Idle), same terms
- public/assets/city/*.glb and assets/kit-cidade: https://github.com/kayquer/kit-cidade-lowpoly (CC0)
- Sky shader: three/addons/objects/Sky.js (MIT, https://github.com/mrdoob/three.js)
- public/assets/city/mosque.glb: "Domed Stone Mosque", https://mint.gg/free-3d-models/domed-stone-mosque (CC0)
- public/assets/city/{egyptian-microbus,white-taxi-sedan,1980s-boxy-sedan,silver-sedan-car,red-hot-hatchback,city-transit-bus}.glb: https://mint.gg/free-3d-models (CC0)
- public/npc/*.fbx: Mixamo (Aj, Remy, Peasant Girl, Prisoner B Styperek, Swagger Walk), downloaded by the user; do not publish the raw files
- public/assets/city/{egyptian-apartment-building,brick-apartment-building}.glb: https://mint.gg/free-3d-models/egyptian-apartment-building and https://mint.gg/free-3d-models/brick-apartment-building (CC0). Originals, plus village house and coffee house (not used yet), in assets/mint-buildings.
- public/assets/city/rope-bridge.glb: https://mint.gg/free-3d-models/rope-bridge (CC0). Original in assets/mint-buildings.

- **WeedsJS** (عشب وزهور): github.com/maxliebscher/WeedsJS، رخصة MIT. اتنسخ كود الأشكال بس (`src`) في `vendor/weedsjs/` مع ملف LICENSE. بنستخدم `createPlantGeometry` (meadow, hay, dandelion, daisy, oxeyeDaisy, yarrow).

- **grasslight-big.jpg** (نسيج الأرض): من ريبو three.js (`examples/textures/terrain`)، الأصل من opengameart.org (dark-grass)، رخصة Creative Commons Attribution 3.0 (CC-BY 3.0). اتعدّل حجمه من المصدر. الملف في `public/assets/ground/`.

- **حركات الاستفزاز** (`public/anim/taunt/`): Taunt, Standing_Taunt_Battlecry, Standing_Taunt_Chest_Thump, Dismissing_Gesture. من github.com/MisterYI/deevid-mixamo-assets (ملفات Mixamo، الريبو من غير رخصة مكتوبة). **ممنوع نشرها مع اللعبة** (Mixamo بتمنع إعادة نشر ملفات الحركة لوحدها): للاستخدام المحلي بس.

- (اتلغى) classic-taildragger-airplane من Mint: اتبدّل بـ EVTOL. الملف الأصلي لسه في assets/mint-planes.

- **EVTOL_nologo.glb** (الطيارة): https://github.com/amvlab/aircraft-models (CC BY 4.0، 188 ك). اتغيّر فيها: بنقسمها لجسم وجناحين وبنصغّرها (8 متر)، وبنغمق لونها لما تتحرق. نص الرخصة في assets/amvlab/LICENSE، والملف في public/assets/city/.

- **أصوات الخبط** (public/assets/sfx، 23 ملف، 240 ك): Kenney «Impact Sounds» 1.0، رخصة CC0 (kenney.nl)، من مستودع github.com/mge372585-png/kenney-audio-packs. اتاخد منها 7 مجموعات بس. نص الرخصة في assets/kenney-impact/License.txt.
- ملحوظة: صوت الطلقة والانفجار (sfx.js) متركّب بالكود (ضوضاء + نبضة واطية + صدى) على طبقة من خبطات Kenney مبطّأة، لأنه مفيش على GitHub طلقة ولا عربيات برخصة صالحة. مستودع Gl1ch5/assets-for-ai-agents فيه أصوات مسحوبة من Crysis/Far Cry من غير رخصة: متستخدمش.

- **أصوات الطلقات والانفجار** (`public/assets/sfx/gun/`، 6 ملفات ogg، ~140 ك): من حزم Lavender CC0 (`100-CC0-SFX/shot_01,02` و`explosion`، و`25-CC0-bang-sfx/shot_01..03`) عبر مستودع github.com/Robj1925/free-sfx-library (CC0 1.0). بتتحط فوق طلقة الكود في sfx.js.

- **أصوات Mixkit** (`public/assets/sfx/mixkit/`، 5 ملفات mp3، ~800 ك): Game gun shot (1662)، Shatter shot explosion (1693)، Dramatic metal explosion impact (1687)، Explosion hit (1704)، Low airplane flying over (1579) من mixkit.co، رخصة Mixkit Sound Effects Free License (استخدام مجاني من غير نسب).

- **سلاح الـAWP** (`public/assets/weapons/awp.glb`، 13 ميجا): من github.com/kevingil/open-strike (`assets/generated/weapons/awp.glb`). الريبو MIT بس الموديل نفسه مصدره مش متأكد (ASSET_LICENSES.md هناك بتقول إن حقوق الموديلات المستوردة مش متأكدة). **متنشرش اللعبة بيه قبل ما تتأكد من الرخصة.** القناصة الأصلية بالكود لسه في `rifle.js` (`buildDragunov`) كاحتياطي.

- **خامة الخشونة (roughness)** (`public/assets/three-textures/brick_roughness.jpg`، 230 ك): من مستودع github.com/mrdoob/three.js (`examples/textures/brick_roughness.jpg`، tag r170، رخصة MIT). بتكسر لمعان الحيطان في props.js.
