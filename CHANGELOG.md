## [1.6.2](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.6.1...v1.6.2) (2026-12-30)


### Bug Fixes

* support localized Unicode color names with NFC normalization (L1 / QA-07) ([4706a5d](https://github.com/jpourdanis/test-automation-best-practices/commit/4706a5ddad3d0da042721b7b879d048c642b2e78))
* use OpenAPI-compatible Unicode BMP ranges and re-vendor shared with tsup 8.5.1 ([b725586](https://github.com/jpourdanis/test-automation-best-practices/commit/b725586f996a734097081478c6d29bd6716a3f72))

## [1.6.1](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.6.0...v1.6.1) (2026-12-30)


### Bug Fixes

* a late list reply or failed reload no longer undoes an added color ([11f757d](https://github.com/jpourdanis/test-automation-best-practices/commit/11f757d886246fb6c00af1e921b7f7ad2530a8cc)), closes [#390](https://github.com/jpourdanis/test-automation-best-practices/issues/390)
* address CodeRabbit's minor findings ([2316910](https://github.com/jpourdanis/test-automation-best-practices/commit/23169103ae9e5ad70566b6d7ee90e2be83e73a09)), closes [#387](https://github.com/jpourdanis/test-automation-best-practices/issues/387) [#390](https://github.com/jpourdanis/test-automation-best-practices/issues/390) [#392](https://github.com/jpourdanis/test-automation-best-practices/issues/392) [#401](https://github.com/jpourdanis/test-automation-best-practices/issues/401)
* guard create-color selection race (S3), freeze picker while saving (S2), and validate refresh array (S1) ([da57e1b](https://github.com/jpourdanis/test-automation-best-practices/commit/da57e1be46630e816f4365919974e06e20a8ba45))
* honour the reduced-motion setting everywhere ([e333c5a](https://github.com/jpourdanis/test-automation-best-practices/commit/e333c5a0a0236acb524006310c11dc19b1ed6507)), closes [#389](https://github.com/jpourdanis/test-automation-best-practices/issues/389)
* readable text on every background, separate load states, valid dialog markup ([7c07236](https://github.com/jpourdanis/test-automation-best-practices/commit/7c07236713ac32fc9f3fca1e7eabac731f29ec16)), closes [#389](https://github.com/jpourdanis/test-automation-best-practices/issues/389) [#390](https://github.com/jpourdanis/test-automation-best-practices/issues/390)

# [1.6.0](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.5.0...v1.6.0) (2026-12-29)


### Bug Fixes

* translate error messages and keep keyboard focus in dialogs ([4a44b70](https://github.com/jpourdanis/test-automation-best-practices/commit/4a44b70add4d2faea02f5d011dad97dba6d7dd56))


### Features

* add a Render Blueprint for the Pact Broker ([a974747](https://github.com/jpourdanis/test-automation-best-practices/commit/a97474750713c677959a8ef2ffaa9640a2480a86))

# [1.5.0](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.4.2...v1.5.0) (2026-12-29)


### Bug Fixes

* address the multi-station review findings ([831c41a](https://github.com/jpourdanis/test-automation-best-practices/commit/831c41a7db8355a4993c8244cbb14585b1b2870b))
* handle edits that overlap other requests, and case-only renames ([2b28a03](https://github.com/jpourdanis/test-automation-best-practices/commit/2b28a03909c28470b6e66faf754c4f5df46a9b42))
* keep edit state correct across target, selection and response changes ([1999da2](https://github.com/jpourdanis/test-automation-best-practices/commit/1999da21f41a9e3e5840ef7f33127ddb542efde1))
* keep the edit dialog open when a delete is cancelled ([95526ce](https://github.com/jpourdanis/test-automation-best-practices/commit/95526cebafbf73ecc1f3b6f7eed99ce9f6524445))
* **mobile:** clear the high-severity advisories ([87d4aea](https://github.com/jpourdanis/test-automation-best-practices/commit/87d4aeacc94c0a2d6cf824654fdc12407a1e4fe0)), closes [hi#severity](https://github.com/hi/issues/severity)
* **mobile:** require domutils 4.1 or later ([ac8e55f](https://github.com/jpourdanis/test-automation-best-practices/commit/ac8e55fa66d5bb03d1caca3fec5cc4b97747d3a0)), closes [hi#severity](https://github.com/hi/issues/severity)
* **mobile:** restore the android and ios start scripts ([0d9ab91](https://github.com/jpourdanis/test-automation-best-practices/commit/0d9ab9140d6382e48eaab359a4c515115abd1c17))
* show delete errors, wrap long names, ignore stale selections ([d81bb85](https://github.com/jpourdanis/test-automation-best-practices/commit/d81bb85ab8bb654966cb3e17965d26277ea7eb77))


### Features

* add contract testing with Pact and an OpenAPI breaking-change gate ([e8369db](https://github.com/jpourdanis/test-automation-best-practices/commit/e8369dbd60bbf95e0fb00f3df9b48c0e28e1f885))
* edit a saved color in the web app ([b402644](https://github.com/jpourdanis/test-automation-best-practices/commit/b4026445c37333898dfb1d7bb94da9a93331ee3e))
* move delete into the edit dialog ([578a652](https://github.com/jpourdanis/test-automation-best-practices/commit/578a6522d401c11e6fa1a6c8ed54325a970078d5))
* show delete as a round badge on the chip's top-left corner ([e774551](https://github.com/jpourdanis/test-automation-best-practices/commit/e7745512938931a7fbf894ea5a38ae2e026a0f67))


### Reverts

* **mobile:** drop the domutils override ([263c08f](https://github.com/jpourdanis/test-automation-best-practices/commit/263c08ff228ad912610765700127a4fc68d7c6f6))

## [1.4.2](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.4.1...v1.4.2) (2026-12-23)


### Bug Fixes

* **ConfirmDialog:** restore focus on close, refocus after busy, and patch npm audit advisories ([bd26fff](https://github.com/jpourdanis/test-automation-best-practices/commit/bd26fff82c1587301705182fd3e5e8ed68f85221))
* **ConfirmDialog:** scope Enter key to focused button and focus Cancel by default ([9d022d2](https://github.com/jpourdanis/test-automation-best-practices/commit/9d022d26914b4fe6896bba73a60c10fbbc9b3bb6))

## [1.4.1](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.4.0...v1.4.1) (2026-12-11)


### Bug Fixes

* **deps:** upgrade mongodb-memory-server to ^12.0.0 ([bdf8658](https://github.com/jpourdanis/test-automation-best-practices/commit/bdf865881b52e295fa1ec72ddf317f2e2949731a))

# [1.4.0](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.3.0...v1.4.0) (2026-12-06)


### Bug Fixes

* **exploratory:** readiness via log timestamps, start only from seed data, unique case IDs ([907a752](https://github.com/jpourdanis/test-automation-best-practices/commit/907a752625d8a8c0871bd05607016f78aa0d9e36))
* **explore:** address review — honest boundary wording, compose web only, evidence paths ([daf9147](https://github.com/jpourdanis/test-automation-best-practices/commit/daf9147b42b933d0556cf35810a4fa65a6e197ef))
* **explore:** seed-complete readiness signal, honest axe coverage, header command ([998bdda](https://github.com/jpourdanis/test-automation-best-practices/commit/998bddaf43e2e545e9f5911e76ca1db7b7cfaf3b))
* **explore:** seed-done check uses the latest API start, not a 3-minute window ([a901ae6](https://github.com/jpourdanis/test-automation-best-practices/commit/a901ae653f1da34a1ff4897afe34b4ac96e0fc79))
* **explore:** wait for API readiness after reseed; valid synthetic name example ([d393da8](https://github.com/jpourdanis/test-automation-best-practices/commit/d393da8a98163a2e1d65bd59f41c55ed6f5871d9))


### Features

* **explore:** add exploratory-tester agent ([7a9b4d1](https://github.com/jpourdanis/test-automation-best-practices/commit/7a9b4d162cf906379f71f4e9199d80488a4fe74f))
* **explore:** add guarded Playwright harness ([3a4e748](https://github.com/jpourdanis/test-automation-best-practices/commit/3a4e748a8acded9b43e67fef3f7f4ddc1ded9f9f))
* **explore:** add MCP-mode request guard ([9af5397](https://github.com/jpourdanis/test-automation-best-practices/commit/9af53973cb6f20b1fb2dcf51e2fe146f724b0f5c))
* **explore:** add read-only policy module and config ([384846c](https://github.com/jpourdanis/test-automation-best-practices/commit/384846c851783114e841e939b1b3d01fc7074b20))
* **explore:** add test-automator agent and document both agents ([6da325d](https://github.com/jpourdanis/test-automation-best-practices/commit/6da325d57a6a4525c7a510a40924cb57968a463d))
* **explore:** local-only interactive exploratory-tester agent ([30f887b](https://github.com/jpourdanis/test-automation-best-practices/commit/30f887bc3c99add8026bf06e56555d532d552fc7))
* **explore:** preload exploratory-testing skill; link playwright-best-practices refs ([7e1b326](https://github.com/jpourdanis/test-automation-best-practices/commit/7e1b32625d2bfb8c654ae56cc31fa4092d209d23))

# [1.3.0](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.2.5...v1.3.0) (2026-12-05)


### Bug Fixes

* **api:** reconnect to MongoDB per request on Vercel ([e5b340a](https://github.com/jpourdanis/test-automation-best-practices/commit/e5b340a351e35fda8486761af815f1e8e6efb1f8))
* constant-time reseed token check, pin MongoDB image ([f4a5c66](https://github.com/jpourdanis/test-automation-best-practices/commit/f4a5c667633fa98887f3dcf4288b60f957a60fa2))
* **server:** compare reseed token without hashing ([027f7c0](https://github.com/jpourdanis/test-automation-best-practices/commit/027f7c0840443b55076a6e353c9c96f4cf0fd2ac))


### Features

* **mobile:** upgrade to Expo SDK 58 (React Native 0.88) ([edc5095](https://github.com/jpourdanis/test-automation-best-practices/commit/edc5095c6c42112b72ae27f35103e038c99154a2)), closes [#315](https://github.com/jpourdanis/test-automation-best-practices/issues/315)

## [1.2.5](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.2.4...v1.2.5) (2026-12-04)


### Bug Fixes

* **deps:** lift security overrides so the audit gates pass ([46227ab](https://github.com/jpourdanis/test-automation-best-practices/commit/46227ab17f516e6c73954d544c505bd44ec19490))

## [1.2.4](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.2.3...v1.2.4) (2026-11-29)


### Bug Fixes

* **deps:** restore nested dotenv 17 for @sentry/bundler-plugins in lockfile ([0901d7e](https://github.com/jpourdanis/test-automation-best-practices/commit/0901d7e56492eccc88505492d9e310cad6d4e375)), closes [#325](https://github.com/jpourdanis/test-automation-best-practices/issues/325)
* **docker:** bump Playwright image to v1.65.0 to match @playwright/test ([ad2a507](https://github.com/jpourdanis/test-automation-best-practices/commit/ad2a507bc6095bfdce82e9b08ae28b091a29b44f)), closes [#311](https://github.com/jpourdanis/test-automation-best-practices/issues/311)
* **mobile:** move all [@wdio](https://github.com/wdio) packages to v10 alongside webdriverio ([4cb8024](https://github.com/jpourdanis/test-automation-best-practices/commit/4cb80244af38cc32dc150c05503ac28b1169982f))
* upgrade mongoose to 9.12.1 to resolve GHSA-gg4r-jv3p-qx3c and GHSA-8332-j7wj-wjw4 ([3f51f30](https://github.com/jpourdanis/test-automation-best-practices/commit/3f51f30e37c556e25d98fc3359b0f5b6034a3132))
* upgrade mongoose to 9.12.1 to resolve GHSA-gg4r-jv3p-qx3c and GHSA-8332-j7wj-wjw4 ([c9b3410](https://github.com/jpourdanis/test-automation-best-practices/commit/c9b34102513e10fda1edc877aedcc09db2645021))

## [1.2.3](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.2.2...v1.2.3) (2026-11-08)


### Bug Fixes

* **deps:** patch new critical/high advisories failing the security gates ([0c9e776](https://github.com/jpourdanis/test-automation-best-practices/commit/0c9e77663fb432e6574f4f859e9239c753dd0205)), closes [#282](https://github.com/jpourdanis/test-automation-best-practices/issues/282)
* **mobile:** keep Expo SDK 57 pins out of the minor-and-patch group ([aa80c57](https://github.com/jpourdanis/test-automation-best-practices/commit/aa80c5709c3900156a0044c768cd8c3494bf9c21))

## [1.2.2](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.2.1...v1.2.2) (2026-11-07)


### Bug Fixes

* **security:** resolve npm audit advisories on fast-uri branch ([feb00c3](https://github.com/jpourdanis/test-automation-best-practices/commit/feb00c346b0433cda1c2386ca38c091afd7cefc2))

## [1.2.1](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.2.0...v1.2.1) (2026-11-07)


### Bug Fixes

* **mobile:** override node-forge to ^1.4.2 for the mobile Trivy scan ([6e63840](https://github.com/jpourdanis/test-automation-best-practices/commit/6e63840df4d7e69cd08287bb6bc7d5b2460f6a7a))
* **mobile:** pin Appium drivers to the last Appium 3 releases ([03584ea](https://github.com/jpourdanis/test-automation-best-practices/commit/03584ea2bd4c70b31eaceb67c296a3f92bb6427a))

# [1.2.0](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.1.6...v1.2.0) (2026-11-02)


### Bug Fixes

* **deps:** bump vulnerable transitive deps flagged by npm audit and Trivy ([ea36827](https://github.com/jpourdanis/test-automation-best-practices/commit/ea36827d71f7ee636c8acff5633a4439a7a3848a))
* **deps:** clear new npm audit and Trivy findings blocking CI ([13eb205](https://github.com/jpourdanis/test-automation-best-practices/commit/13eb205a72a4321a3cb8ab7637a9d725979a7e6e))
* **deps:** patch body-parser and undici advisories failing the security gates ([292d4b8](https://github.com/jpourdanis/test-automation-best-practices/commit/292d4b8f3af55fe4347f737878598865f26efc7c))
* **i18n:** handle rejection of the i18next init promise ([c368a07](https://github.com/jpourdanis/test-automation-best-practices/commit/c368a07d43b7a1497798b3a028c87eba46387898))
* **mobile:** bump vulnerable transitive deps flagged by Trivy ([4b1682c](https://github.com/jpourdanis/test-automation-best-practices/commit/4b1682c52c938b0cb806900ebb4fb377a941f108))
* **mobile:** clear high npm audit findings in the test toolchain ([2955c2d](https://github.com/jpourdanis/test-automation-best-practices/commit/2955c2d99cc4ab35f60fee026f06b92580aac9f2))
* **mobile:** override zod to ^4.6.6 for CVE-2023-54404 ([664515d](https://github.com/jpourdanis/test-automation-best-practices/commit/664515d58a83fa6b9c0751dcafd2b55132407c2e))
* **mobile:** pin React Native peer deps so lockfile keeps them ([8deca91](https://github.com/jpourdanis/test-automation-best-practices/commit/8deca91084efc33c581b7c619eac42108be23397))
* **scripts:** vendor:shared:check also verifies the mobile lockfile ([ee2cb90](https://github.com/jpourdanis/test-automation-best-practices/commit/ee2cb901ce7de68776a7bf6d7035412f8bdfb039))
* **security:** resolve npm audit advisories on github-actions branch ([8f7f829](https://github.com/jpourdanis/test-automation-best-practices/commit/8f7f8291733131ee1c9d9dbe9446a5ee9a1ea95f))
* **security:** resolve npm audit advisories on multi branch ([e90f861](https://github.com/jpourdanis/test-automation-best-practices/commit/e90f861c0e2ce09109e5a7b6a6393b0aed6ebd05))
* update mobile vendored shared tarball for zod bump ([81cbd2e](https://github.com/jpourdanis/test-automation-best-practices/commit/81cbd2e540659888765f2b47c00bbcbce4cde3e0))


### Features

* **mobile:** upgrade to Expo SDK 57 (React Native 0.86, React 19.2) ([4920b3a](https://github.com/jpourdanis/test-automation-best-practices/commit/4920b3a37676e701586ea54b6905180f7239341c))

## [1.1.6](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.1.5...v1.1.6) (2026-09-25)


### Bug Fixes

* **deps:** hold mongoose at 9.9.x and @percy/cli at 1.32.8; resync server lockfile ([f4b164a](https://github.com/jpourdanis/test-automation-best-practices/commit/f4b164a5dad60c8b904e9ab3719c29255a5b5c25)), closes [hi#severity](https://github.com/hi/issues/severity)
* **deps:** override adm-zip to ^0.6.1 ([b73045d](https://github.com/jpourdanis/test-automation-best-practices/commit/b73045d726a2bdc00967e84b64e72e673b95d876))

## [1.1.5](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.1.4...v1.1.5) (2026-09-09)


### Bug Fixes

* **server:** resync standalone lockfile with mongoose 9.9.5 bump ([fd18dc1](https://github.com/jpourdanis/test-automation-best-practices/commit/fd18dc1394dc7e8fae4e4e39150bc1703fbe8e8e))

## [1.1.4](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.1.3...v1.1.4) (2026-09-09)


### Bug Fixes

* **mobile:** stop relying on mobile's hoisted devDependencies at root ([b4275f2](https://github.com/jpourdanis/test-automation-best-practices/commit/b4275f212ad708f14ebb772ffa0b78e5df2afe8f))
* **server:** bump @stryker-mutator/jest-runner to 10.0.0 to match core ([c500770](https://github.com/jpourdanis/test-automation-best-practices/commit/c5007704284b02af9aa6b3c9e73739cd1689704b))

## [1.1.3](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.1.2...v1.1.3) (2026-09-05)

### Bug Fixes

- bump @playwright/test to 1.63.0 to match Docker image ([c403b1d](https://github.com/jpourdanis/test-automation-best-practices/commit/c403b1d8ec40d173876bb868945bca9651539894))

## [1.1.2](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.1.1...v1.1.2) (2026-09-05)

### Bug Fixes

- **ci:** use correct eas build:list flags and filter by commit server-side ([dc3260e](https://github.com/jpourdanis/test-automation-best-practices/commit/dc3260e349e46d287c48e228e71d7aed775d6c92))

## [1.1.1](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.1.0...v1.1.1) (2026-09-05)

### Bug Fixes

- suppress libuuid CVEs unpatchable on amd64 in frontend Trivy scan ([fcf236f](https://github.com/jpourdanis/test-automation-best-practices/commit/fcf236f3f191277f6a4192053d44fb864853577d))
- sync root package-lock.json with server jest 30.5.1 bump ([ca070e7](https://github.com/jpourdanis/test-automation-best-practices/commit/ca070e7bea16c9993a5b77379c1c921d1536920a))

# [1.1.0](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.0.5...v1.1.0) (2026-09-04)

### Bug Fixes

- **ci:** enforce security scan gate, don't let it silently pass ([69ab84f](https://github.com/jpourdanis/test-automation-best-practices/commit/69ab84f5795eb877d7dd482fc966c8c4a303fa98)), closes [hi#severity](https://github.com/hi/issues/severity)
- **ci:** replace deprecated MegaLinter gitleaks with betterleaks ([b24a2b9](https://github.com/jpourdanis/test-automation-best-practices/commit/b24a2b92deee8119cd1e96703e506e2b435e284f))
- **ci:** resync Playwright container image and unblock BDD tests ([9cb7063](https://github.com/jpourdanis/test-automation-best-practices/commit/9cb706378f1fa14391f1496f04e84511272fbafa))
- **ci:** scope npm audit away from mobile workspace ([478191e](https://github.com/jpourdanis/test-automation-best-practices/commit/478191e857007cb62e6fee52442d5e0ed084d2b5))
- **ci:** scope npm audit away from mobile workspace ([0be741d](https://github.com/jpourdanis/test-automation-best-practices/commit/0be741d20dda2e4d1f9d2c67e05ff1d445e3da40))
- **deps:** add eslint as an explicit root devDependency ([9d46f56](https://github.com/jpourdanis/test-automation-best-practices/commit/9d46f568d9b2f89f8c72a4960bf89d5b954fd7fb))
- **deps:** scope brace-expansion CVE override to the exact broken consumer ([034cd18](https://github.com/jpourdanis/test-automation-best-practices/commit/034cd18d78c82fe02b5168a221c623bcd79af08b))
- **deps:** scope esbuild platform binary to tsup's pinned version ([f82970c](https://github.com/jpourdanis/test-automation-best-practices/commit/f82970c6f1eb8541a1f60cae9f6d176116b2073a))
- **deps:** sync package-lock.json (missing picomatch@4.0.7 entry broke npm ci) ([78a483c](https://github.com/jpourdanis/test-automation-best-practices/commit/78a483c583280df9c56b6b74128fc386f58bac53))
- **docker:** upgrade alpine packages in frontend image to patch OpenSSL CVE ([79c5017](https://github.com/jpourdanis/test-automation-best-practices/commit/79c5017104e5582e011909ed621783c01d84470e))
- **mobile:** capture Metro log on any E2E failure, not just startup ([f4ce7ef](https://github.com/jpourdanis/test-automation-best-practices/commit/f4ce7ef9951b2da8ee7fc9cedf28eb0820af46d8))
- **mobile:** force Expo Go mode in CI, not dev-client lookup ([0e946cd](https://github.com/jpourdanis/test-automation-best-practices/commit/0e946cd1619c3670d5e0a6d1d9bad0c6f69cf3fe))
- **mobile:** pass EXPO_TOKEN to the Expo Go start step ([e4adf5f](https://github.com/jpourdanis/test-automation-best-practices/commit/e4adf5fe76c2c378dc02b26cfa4ecca3da049286))
- **mobile:** pin react/react-dom to 19.1.0 for react-native 0.81.5 compat ([94961e9](https://github.com/jpourdanis/test-automation-best-practices/commit/94961e9030b5cad99837799afd09b78928b3886c))
- **mobile:** pre-dismiss Expo Go onboarding on iOS simulator ([8be6b74](https://github.com/jpourdanis/test-automation-best-practices/commit/8be6b74a55b66d361276e006030b46715c34d6fe))
- **mobile:** reach Metro via adb reverse on Android, add iOS log capture ([e555f81](https://github.com/jpourdanis/test-automation-best-practices/commit/e555f81f81132bec1d962ec6816197e0bb7b1646))
- **mobile:** reload via deep link instead of native app restart ([86aa787](https://github.com/jpourdanis/test-automation-best-practices/commit/86aa787cbb732438f1e0e8d354dbd4ccebe0f1b2))
- **mobile:** remove brace-expansion override breaking EAS native builds ([ec4bf77](https://github.com/jpourdanis/test-automation-best-practices/commit/ec4bf77fd71bea215fb5853aa1f35fac5fb96073))
- **mobile:** resolve unit test and security scan failures from react version pin ([22921c2](https://github.com/jpourdanis/test-automation-best-practices/commit/22921c289c757366c69c946bd7f657801a166fe8))
- **mobile:** run E2E against Expo Go instead of EAS-built binaries ([d65485d](https://github.com/jpourdanis/test-automation-best-practices/commit/d65485db6f2debb5f82d7165f05aa0ef5b8f58d0))
- **mobile:** stop Appium auto-launch racing deep link ([ea2a499](https://github.com/jpourdanis/test-automation-best-practices/commit/ea2a49904154f9406fd27bfea402567c947894c8))
- **security:** bump sonarqube-scanner to 5.0.0 to clear adm-zip high finding ([596f596](https://github.com/jpourdanis/test-automation-best-practices/commit/596f5961220e9283c0cb07a5389b15293bab366d))
- **security:** resolve remaining container/npm audit high findings ([027a42b](https://github.com/jpourdanis/test-automation-best-practices/commit/027a42b87df4ce0130a5efebcfc7d2861bcf165b))
- **vercel:** use npm ci for deterministic installs ([d00bf80](https://github.com/jpourdanis/test-automation-best-practices/commit/d00bf804c3f9998ecae9fd2d610f0f7d423526bf))

### Features

- **mobile:** add Android APK build to the simulator EAS profile ([7c7676c](https://github.com/jpourdanis/test-automation-best-practices/commit/7c7676cdfd9267e5781bd02c356783801ab6d153))

### Performance Improvements

- **ci:** actually disable gitleaks — it was still running alongside betterleaks ([fccd294](https://github.com/jpourdanis/test-automation-best-practices/commit/fccd2948e81ac48776d625f5a353a5f9dd179c81))
- **ci:** trim redundant/heavy MegaLinter linters and reporters ([9d5d8ee](https://github.com/jpourdanis/test-automation-best-practices/commit/9d5d8ee4eae7404547fa386f8eed2f9459ce94da))

### Reverts

- **deps:** restore brace-expansion override to ^5.0.9 ([28de9b9](https://github.com/jpourdanis/test-automation-best-practices/commit/28de9b9b717dcbbe6dda392fb1a09601a4692f06))
- **mobile:** switch mobile E2E back to EAS-built binaries ([1c1d01e](https://github.com/jpourdanis/test-automation-best-practices/commit/1c1d01ebc5f65879b446019f6177c5ea0c90ab8b))

## [1.0.5](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.0.4...v1.0.5) (2026-08-24)

### Bug Fixes

- **ci:** bump allure-report-action to v1.14 -> v1.15 to fix xargs missing error ([b904c0d](https://github.com/jpourdanis/test-automation-best-practices/commit/b904c0d2ed54752c56d2e3ddb165ba3720ede1da))
- **ci:** pin schemathesis action version to 4.25.0 ([adfa16d](https://github.com/jpourdanis/test-automation-best-practices/commit/adfa16d820470e7531501c3e0d31baf1bd759ab0))
- **deps:** regenerate lockfile to keep npm ci in sync ([8dff303](https://github.com/jpourdanis/test-automation-best-practices/commit/8dff3039a0e57a9f076acc5bb3d9dfbeb090aefc))
- **docker:** stop shipping build-time npm CLI and shared-package tooling in API image ([b422bed](https://github.com/jpourdanis/test-automation-best-practices/commit/b422bedc2a7625ec9fd3a633a6b6f6427befe68c))
- **lint:** add sigstore to cspell dictionary ([813fc8f](https://github.com/jpourdanis/test-automation-best-practices/commit/813fc8ff34877c37653eaa53ad7854075da45dbd))
- **security:** bump brace-expansion and svgo to patched versions ([7ffad59](https://github.com/jpourdanis/test-automation-best-practices/commit/7ffad59dd78baa9e94d3345bee83ae0eb222f8d5)), closes [HI#severity](https://github.com/HI/issues/severity)
- **security:** bump postcss, shell-quote, tar, and websocket-driver to patched versions ([5b3998d](https://github.com/jpourdanis/test-automation-best-practices/commit/5b3998dcca2d17ccb0ece154d4acbe99ccfed7b6))
- **security:** bump root fast-uri to patched 3.1.5 ([ef55c27](https://github.com/jpourdanis/test-automation-best-practices/commit/ef55c2726f1d781ac64175e2c1df8a6179b07ab9))
- **security:** bump stale override floors to patch high/critical CVEs ([e41e435](https://github.com/jpourdanis/test-automation-best-practices/commit/e41e4352572e07758efdcfdd597397e5f9d0c7d1))
- sync package-lock.json with undici 6.28.0 ([1d3e0c0](https://github.com/jpourdanis/test-automation-best-practices/commit/1d3e0c0e0eaae092cdc5ff1ee413ff0ee2ce738d))

## [1.0.4](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.0.3...v1.0.4) (2026-06-24)

### Bug Fixes

- **ci:** resolve Trivy and Playwright browser install failures ([f0335f7](https://github.com/jpourdanis/test-automation-best-practices/commit/f0335f7ca57c9a0ab8c75e31562804141255f8f8))
- **security:** patch CRITICAL/HIGH CVEs in mobile dependencies ([4cfa7fb](https://github.com/jpourdanis/test-automation-best-practices/commit/4cfa7fbba362818b0c72ec224ed10a07d7c70846))

## [1.0.3](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.0.2...v1.0.3) (2026-06-09)

### Bug Fixes

- **mobile:** align react version with react-test-renderer to fix unit test failures ([d512bf0](https://github.com/jpourdanis/test-automation-best-practices/commit/d512bf0344bc9ce0ec65b5887adf58d507df64cd))

## [1.0.2](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.0.1...v1.0.2) (2026-06-08)

### Bug Fixes

- **mutation:** resolve jest-environment-node@30 via jest-runner nested path ([a1fe534](https://github.com/jpourdanis/test-automation-best-practices/commit/a1fe5343dadaf1aa9d44016c62fe200b6141d108))
- resolve merge conflict and revert mobile jest to v29 ([a84a4bc](https://github.com/jpourdanis/test-automation-best-practices/commit/a84a4bc57d9304a5ce2ee2d36c599d4438064593))

## [1.0.1](https://github.com/jpourdanis/test-automation-best-practices/compare/v1.0.0...v1.0.1) (2026-06-07)

### Bug Fixes

- **ci:** fix release workflow protected-branch push failure and Node 20 deprecation ([3aff122](https://github.com/jpourdanis/test-automation-best-practices/commit/3aff122b8f91c297f1b5c57cd378e8a0730e8ec0))
- **ci:** revert release token back to GITHUB_TOKEN ([b6936e7](https://github.com/jpourdanis/test-automation-best-practices/commit/b6936e7bd474d89fdecdfffbccbd5700c915da8e))

# 1.0.0 (2026-06-07)

### Bug Fixes

- add --preserve-symlinks to NODE_OPTIONS for server tests ([6bfe36c](https://github.com/jpourdanis/test-automation-best-practices/commit/6bfe36c6cc1c4887e0378539328857e874c2f562))
- add @rollup/rollup-linux-x64-musl for Alpine Docker builds ([c6e49e5](https://github.com/jpourdanis/test-automation-best-practices/commit/c6e49e5f675574b0b79186c32e8a16f2bdf6aac4))
- Add `--legacy-peer-deps` flag to the `npm ci` command in the Dockerfile. ([ff7fab1](https://github.com/jpourdanis/test-automation-best-practices/commit/ff7fab1007479f5ae1361e8abdc7e7019112468e))
- add conditional checks and error handling for artifact downloads and report merging in CI workflow ([43eb4a3](https://github.com/jpourdanis/test-automation-best-practices/commit/43eb4a3d77e8c1d31600e1d9f1d7e8d48cc7c61b))
- add conditional container teardown and ignore integration tests when Ryuk is disabled ([629c509](https://github.com/jpourdanis/test-automation-best-practices/commit/629c509d0e8fe1e8cac94494e1edf6d57c4405da))
- add error handling and validation for log extraction in gemini-pipeline-fixer workflow ([008fa85](https://github.com/jpourdanis/test-automation-best-practices/commit/008fa85b9165cd8645e58d17375dc134261dfc03))
- add explicit Appium hostname and port to WDIO config ([548a974](https://github.com/jpourdanis/test-automation-best-practices/commit/548a974026f185c1170ffa3dfd580a272aa690a4))
- add file extensions to NYC configuration for coverage ([539e70d](https://github.com/jpourdanis/test-automation-best-practices/commit/539e70d2f3630351e073458d6401d59b0431afd2))
- add Jest configuration for coverage collection and update NYC exclusions ([81cafdd](https://github.com/jpourdanis/test-automation-best-practices/commit/81cafdd41f03d681681d5c86ab6556c8d46fd50d))
- Add Playwright browser arguments for stable headless execution in CI. ([1d23813](https://github.com/jpourdanis/test-automation-best-practices/commit/1d238139170c1ca5deeb4a7c606a2f62e3f5376f))
- add sudo to CI file operations and update Allure badge style in README ([8c51257](https://github.com/jpourdanis/test-automation-best-practices/commit/8c51257bb1cd58123bf960775bab190ef1eaf2c0))
- adjust artifact extraction path and update WebdriverIO configuration for improved timeout settings ([77b3f41](https://github.com/jpourdanis/test-automation-best-practices/commit/77b3f41942f5543eb7a7c2e6e49caac1f50b2463))
- anchor FILTER_REGEX_INCLUDE pattern to match from start of path ([b45dcd2](https://github.com/jpourdanis/test-automation-best-practices/commit/b45dcd20e1db7c553c1338d44ada9afd421e3bef))
- Correct command for running sharded e2e tests in CI workflow ([adc6bc6](https://github.com/jpourdanis/test-automation-best-practices/commit/adc6bc6ee8272fe82b7451e6bcc08c1be2cb31c5))
- correct docker/setup-buildx-action input and add pull-requests permission ([e01ff40](https://github.com/jpourdanis/test-automation-best-practices/commit/e01ff40437e0ec3f24b9c5525a9a825cfaba5c4e))
- correct docker/setup-buildx-action input and add pull-requests permission ([3662540](https://github.com/jpourdanis/test-automation-best-practices/commit/3662540cffe92ff655b477e71d2db7d2aed4fb62))
- correct FILTER_REGEX_INCLUDE pattern in MegaLinter configuration ([55e872e](https://github.com/jpourdanis/test-automation-best-practices/commit/55e872ecfcaad086ac83e3082bcd280d3c847211))
- correct trivy template path by using github.workspace environment variable ([fb2c2a0](https://github.com/jpourdanis/test-automation-best-practices/commit/fb2c2a000b9319d32395a622d68a63a1c47386ad))
- delete config-overrides.js ([#24](https://github.com/jpourdanis/test-automation-best-practices/issues/24)) ([5bf617b](https://github.com/jpourdanis/test-automation-best-practices/commit/5bf617b975019afa9eb9a9d25f1ad95484dbe7b8))
- don't close the pages and let the context close them. ([#9](https://github.com/jpourdanis/test-automation-best-practices/issues/9)) ([e42965f](https://github.com/jpourdanis/test-automation-best-practices/commit/e42965f84ce074296f7010764feac7aafdd173ae))
- **e2e:** wait for API response and CSS transition in visual snapshot test ([8f66d0f](https://github.com/jpourdanis/test-automation-best-practices/commit/8f66d0febe10c3bb6b9672f1471e0e69b56e0072))
- enhance i18next integration for color picker and update translation handling in tests ([e16ce2c](https://github.com/jpourdanis/test-automation-best-practices/commit/e16ce2c579efd82e2a8f4682e8daf2de08e5295c))
- enhance iOS E2E workflow with early simulator boot, WDA caching, and video recording on test failure ([c07c6fe](https://github.com/jpourdanis/test-automation-best-practices/commit/c07c6fe7720769e0b96c5818e24c4f8558ef9381))
- improve color chip display logic to avoid race conditions in color addition ([64e4f35](https://github.com/jpourdanis/test-automation-best-practices/commit/64e4f35ec5d2e0addf2f69a9f523b18caae26b88))
- improve hexToRgb function and enhance ColorPicker accessibility ([3f3f05f](https://github.com/jpourdanis/test-automation-best-practices/commit/3f3f05fe6d09d7e6cde75af20c6b16ac1302b5a9))
- increase wait timeouts and update cross-platform selection state assertion for Android compatibility ([d3b7ad2](https://github.com/jpourdanis/test-automation-best-practices/commit/d3b7ad2a441ae69de65b8eac4615e08965501859))
- increase WDA launch and connection timeouts to 20 minutes ([e0245c0](https://github.com/jpourdanis/test-automation-best-practices/commit/e0245c037a7d8e2ad4f230f5aea7437b91fba734))
- install ffmpeg for screen recording and fix horizontal scroll direction ([baf8d53](https://github.com/jpourdanis/test-automation-best-practices/commit/baf8d53624c40c16830fbdb8e486ca2f20a4ee7d))
- integrate i18next for color picker translations and enhance error messages ([4d681e3](https://github.com/jpourdanis/test-automation-best-practices/commit/4d681e3a02237134f3ceda0c871def23f8207f0f))
- merge main and sync lock files for @testcontainers/mongodb 12.0.1 ([694327b](https://github.com/jpourdanis/test-automation-best-practices/commit/694327ba805e238ebd82e7db2f965677d3b5b3b2)), closes [#132](https://github.com/jpourdanis/test-automation-best-practices/issues/132)
- move allowed-hosts configuration to root level in Percy config ([db903fe](https://github.com/jpourdanis/test-automation-best-practices/commit/db903fee6b445588ba8952e5ec81defeb024bbd1))
- package.json & package-lock.json to reduce vulnerabilities ([8a88e20](https://github.com/jpourdanis/test-automation-best-practices/commit/8a88e20af65dd6bbd440c180278dca8ac1df1e7a))
- patch playwright internals for browserstack-node-sdk compatibility ([0755a66](https://github.com/jpourdanis/test-automation-best-practices/commit/0755a662c4bf8946b8636f2f8e7bb5f291c257cc))
- refine color name validation regex to only allow alphanumeric characters and spaces ([4d9c287](https://github.com/jpourdanis/test-automation-best-practices/commit/4d9c2876d042c7c6ce342d0ea29dcc75daa6c21d))
- remove unnecessary line continuation character from Dockerfile RUN command ([19afaa4](https://github.com/jpourdanis/test-automation-best-practices/commit/19afaa42b1d7818479b9ea530fb1e4bcd7b5c168))
- replace invalid workspaceRoot with file: dep + pre-install build hook ([12c5e8e](https://github.com/jpourdanis/test-automation-best-practices/commit/12c5e8e9e3b90c971eaf7a16b19bd517754e9364))
- resolve @color-app/shared on EAS Cloud builds ([6c98274](https://github.com/jpourdanis/test-automation-best-practices/commit/6c9827473e67c9d478be152bbf97089940c88a5b))
- resolve merge conflicts and sync lock files for mongoose 9.6.3 + swagger-jsdoc 6.3.0 ([06712b4](https://github.com/jpourdanis/test-automation-best-practices/commit/06712b45f72ed9ab27bdc51eb076981022c8bf48)), closes [#132](https://github.com/jpourdanis/test-automation-best-practices/issues/132)
- restore sonar scanner download and fix EAS artifact auth ([629a79f](https://github.com/jpourdanis/test-automation-best-practices/commit/629a79fc68f9f2f419d195420c373e1048412fc0))
- set CI=true in server Dockerfile to skip husky prepare script ([75a38a7](https://github.com/jpourdanis/test-automation-best-practices/commit/75a38a7a89aeab0160c44f4fa244e32544e08fe0))
- simplify API_URL assignment logic for improved clarity ([823c7d6](https://github.com/jpourdanis/test-automation-best-practices/commit/823c7d6cc18ff16b7fa238c0f31dfe9d91432ad1))
- skip husky prepare script in CI environments ([492c003](https://github.com/jpourdanis/test-automation-best-practices/commit/492c003ca7c10e28f4d3d1f078ee1a736ce4641c))
- standardize browser sandbox arguments across CI workflow, scripts, and performance test configuration ([ccc605d](https://github.com/jpourdanis/test-automation-best-practices/commit/ccc605d65d0c30fa78c3505582d9935a65c82fd0))
- sync root package-lock.json after testcontainers workspace bump ([72bcbef](https://github.com/jpourdanis/test-automation-best-practices/commit/72bcbef1119f836574ea2f4ea252729ab31de6b4))
- update accessibility tests and color management logic for improved translations and button visibility ([538cd72](https://github.com/jpourdanis/test-automation-best-practices/commit/538cd7222d79b776f1bc5cf12fc3a2997ace97b6))
- update Android resource ID selector and remove unnecessary scroll action in color picker tests ([4b660bc](https://github.com/jpourdanis/test-automation-best-practices/commit/4b660bc2f82b00b582b35205c891b17724ea77a2))
- update button selectors for improved visibility and interaction in HomePage component ([3107a33](https://github.com/jpourdanis/test-automation-best-practices/commit/3107a335afc16197c8a557758bc5cdf1831b10b8))
- update cache dependency paths and adjust shared package build process in setup action ([9d31b13](https://github.com/jpourdanis/test-automation-best-practices/commit/9d31b137749fa835e91c304c0fa1bc912cd342a7))
- Update CI health checks to use 127.0.0.1 and bind server to 0.0.0.0. ([db4d2e4](https://github.com/jpourdanis/test-automation-best-practices/commit/db4d2e4e7ce918bada1ed5622a33f8f5fda7f5b2))
- update color name validation pattern to allow spaces ([2971f1d](https://github.com/jpourdanis/test-automation-best-practices/commit/2971f1dd894069e08f8f659183d45be0f3d455cd))
- Update color name validation regex to allow only alphanumeric characters and spaces. ([3b4b570](https://github.com/jpourdanis/test-automation-best-practices/commit/3b4b570e1d4f518e31427915385ea4e835a7360a))
- update cspell configuration and README for improved clarity on unit and component testing ([85c3fea](https://github.com/jpourdanis/test-automation-best-practices/commit/85c3fea268d9338fe00612d01492d9b2c01a515e))
- update Dockerfile to use node:22-alpine3.23 and modify ConfirmDialog for better accessibility ([c91facd](https://github.com/jpourdanis/test-automation-best-practices/commit/c91facdb8b3e2b7cc127dfd95f89a2f714d68d7d))
- Update expected API validation error messages for missing name and hex fields in API tests. ([b80d0cf](https://github.com/jpourdanis/test-automation-best-practices/commit/b80d0cfce24467ebdc978a5ad3b0db00cd825de4))
- update iOS app version to 18.5 and adjust artifact extraction path ([c5a77fe](https://github.com/jpourdanis/test-automation-best-practices/commit/c5a77fef488085fd441887d15e6458d7b9c0b146))
- update mobile dependencies installation path and add mobile dependencies step ([fcd4dd5](https://github.com/jpourdanis/test-automation-best-practices/commit/fcd4dd5a3c899a3765738f4c6682282d506c68f3))
- update module resolution and shared package build process ([a9fc58a](https://github.com/jpourdanis/test-automation-best-practices/commit/a9fc58a02a9dadf000b6c0755e67f45257e3d0e3))
- update name validation regex to disallow leading or trailing spaces and add error handling to delete endpoint ([b40765a](https://github.com/jpourdanis/test-automation-best-practices/commit/b40765a66b0c954d97ab4ec289c04a3a8431bc86))
- update README to replace demo.webp with demo.gif and enhance color picker tests ([9eb28a7](https://github.com/jpourdanis/test-automation-best-practices/commit/9eb28a773acb7b6a3b2b8ec4dee7029b9b8579bd))
- update root package-lock.json to sync mongodb-memory-server to 11.2.0 ([abee791](https://github.com/jpourdanis/test-automation-best-practices/commit/abee791a28a2b3ca1b6f4f7d082c0dd8869f3cb3))
- update root package-lock.json to sync mongoose to 9.6.3 ([348bc16](https://github.com/jpourdanis/test-automation-best-practices/commit/348bc168157063193daab8ffdd12883525ed2023))
- update root package-lock.json to sync swagger-jsdoc to 6.3.0 ([21d36b4](https://github.com/jpourdanis/test-automation-best-practices/commit/21d36b4d94dd2fc54cf7c119888bf91f0799136f))
- update Snyk organization configuration to use secrets exclusively in CI workflow ([f32fbd1](https://github.com/jpourdanis/test-automation-best-practices/commit/f32fbd1c1a564a0152a9186515392f61b5790c6e))
- update Trivy template path to local workspace and add download step in CI workflows ([8e9b1ee](https://github.com/jpourdanis/test-automation-best-practices/commit/8e9b1ee2fcc903fdac855f538bde13a99cdc9d3d))
- update visual tests and improve ResizeObserverStub formatting for consistency ([4419ee4](https://github.com/jpourdanis/test-automation-best-practices/commit/4419ee4c610a4f0019c893468afdc257d84bd6e3))
- use bare module specifier for expo tsconfig extends in mobile ([ce84717](https://github.com/jpourdanis/test-automation-best-practices/commit/ce84717126f02a50868edf9ec67ba68df117ac89))

### Features

- Add `minProperties: 1` constraint to the `UpdateColor` schema. ([a26e78d](https://github.com/jpourdanis/test-automation-best-practices/commit/a26e78d708b690d6fe479b0dfedeb459ef0ec448))
- add 405 method handlers for Swagger routes and strengthen test coverage for API mutants and schema validation. ([e9d0d8e](https://github.com/jpourdanis/test-automation-best-practices/commit/e9d0d8e9844fd47d6e98aa86e9a2c2d3a57ec079))
- Add advanced network mocking test scenarios, improve Docker Compose service health checks, and update CI API readiness. ([21b09a4](https://github.com/jpourdanis/test-automation-best-practices/commit/21b09a449e541410c0066e821782a71429c2ab0c))
- Add Allure reporter `links.issue` configuration and update `allure.issue` calls to use the defined URL template. ([d1a98e2](https://github.com/jpourdanis/test-automation-best-practices/commit/d1a98e2eda79dc4115872296517c77697f4470f4))
- add alphanumeric validation tests for API endpoints and update SonarQube exclusion rules ([7909345](https://github.com/jpourdanis/test-automation-best-practices/commit/790934589c07562b0f6cc30481499d8ad8b87b6e))
- Add an ID and `continue-on-error` to the Schemathesis tests step and include its outcome in the pipeline failure condition. ([edecd7c](https://github.com/jpourdanis/test-automation-best-practices/commit/edecd7c6992abc039bd820ca26783f99aeecf7c4))
- add Android configuration and test script for WebdriverIO mobile automation ([ea92ff2](https://github.com/jpourdanis/test-automation-best-practices/commit/ea92ff24e34b3f9020123f7280952c4aa00b1e5b))
- Add API tests for color listing, non-existent color handling, duplicate color creation, and color deletion. ([b8ef361](https://github.com/jpourdanis/test-automation-best-practices/commit/b8ef361429141990cfd7d7289424646d24afa5a9))
- add automated Gemini AI workflow to investigate and patch CI pipeline failures ([ab8db0b](https://github.com/jpourdanis/test-automation-best-practices/commit/ab8db0b58f7159468a02911918a2ffdd9636504b))
- add BDD test step for mocked API colors and increase Docker build memory limit to prevent OOM errors ([51cafb7](https://github.com/jpourdanis/test-automation-best-practices/commit/51cafb79ffd37b94703f30f96b537ce70e71c193))
- Add Behavior-Driven Development (BDD) support using playwright-bdd and Cucumber. ([29bbf97](https://github.com/jpourdanis/test-automation-best-practices/commit/29bbf9731b0d791cda8074d8c14748953a244e35))
- add BrowserStack support for E2E testing and update documentation ([8e2d328](https://github.com/jpourdanis/test-automation-best-practices/commit/8e2d328e40ada319145d72fd220cc8c57bd77c2b))
- add BrowserStack workflow for E2E testing and update configuration ([ff1cbee](https://github.com/jpourdanis/test-automation-best-practices/commit/ff1cbee67d554ee03767c6fd8ed574cef385644b))
- Add Chrome project configuration for cross-browser tests. ([a798523](https://github.com/jpourdanis/test-automation-best-practices/commit/a798523fa60de1f6f316a23ccabf6d74ad4f7d6a))
- Add CI test retries and configure Allure reporter to automatically mark network-related failures as flaky. ([22ad1f9](https://github.com/jpourdanis/test-automation-best-practices/commit/22ad1f978a9a084dac06e9ccf3cfe753af9a6679))
- Add code coverage environment variable, create coverage output directory, and include a coverage summary step in the CI workflow. ([44f9811](https://github.com/jpourdanis/test-automation-best-practices/commit/44f9811fab4dc8ec730e2b8d6d7d3ba12d3206c2))
- add ColorPicker component with color conversion utilities and ColorWheel ([a76a564](https://github.com/jpourdanis/test-automation-best-practices/commit/a76a564a210d87bd518ecd5b595483c29d6a8b14))
- add Dependabot configuration for automated dependency updates and document usage in README ([9c8c864](https://github.com/jpourdanis/test-automation-best-practices/commit/9c8c864958a013c18fa88c9d02b67759f27b41c9))
- add dynamic test status badges to README and update CI workflow to expose summary JSON for reporting ([02504d0](https://github.com/jpourdanis/test-automation-best-practices/commit/02504d010d77b70dfcd3e58cf1da5d7a0fdac69b))
- Add internationalization (i18n) support and update e2e tests to verify dynamic language content. ([8264adb](https://github.com/jpourdanis/test-automation-best-practices/commit/8264adbeba3ae1d610a055335c41900a16654b72))
- add Jest unit testing suite and CI workflow for mobile components ([5fe1dcd](https://github.com/jpourdanis/test-automation-best-practices/commit/5fe1dcd5a375acea72fce1ffd49df7df0f7a286a))
- Add k6 performance testing for API and UI, including CI integration and documentation. ([ae372f2](https://github.com/jpourdanis/test-automation-best-practices/commit/ae372f2bf2b0690b39d2575c8f2dc10ee6fcab1b))
- Add Lighthouse accessibility audit, enhance ARIA attributes, and update translations for improved accessibility. ([565b960](https://github.com/jpourdanis/test-automation-best-practices/commit/565b9609eca12b07e34009bf3580948454e18b73))
- add lodash and lodash-es dependencies to package.json ([e8fd8c4](https://github.com/jpourdanis/test-automation-best-practices/commit/e8fd8c471e65f10bdf28190989433ec395c1f7b2))
- Add MegaLinter configuration to filter analysis to `src` and `server` directories. ([d3dc518](https://github.com/jpourdanis/test-automation-best-practices/commit/d3dc5182857ffaff3fee7d0f8e4b10559b38efcb))
- add MegaLinter job to CI workflow. ([db86ef3](https://github.com/jpourdanis/test-automation-best-practices/commit/db86ef3c679f6b6cfd38700f769f4cb92fd6bf86))
- add mobile static analysis job and SonarCloud scan to mobile-e2e workflow ([e7989a4](https://github.com/jpourdanis/test-automation-best-practices/commit/e7989a4be77b25e29d54bac336a08bef7d8f886e))
- Add non-whitespace validation for color names and move API property testing to a dedicated CI job. ([ffde10d](https://github.com/jpourdanis/test-automation-best-practices/commit/ffde10de9ff29bb3f6cbfb3d4f9d624ee9e9f96b))
- add openapi-types dependency to server package ([a1235b9](https://github.com/jpourdanis/test-automation-best-practices/commit/a1235b95d33ae6df7c6e466ad228f4a62a4cdfc3))
- add performance testing workflows for API and UI in production ([9ba1daf](https://github.com/jpourdanis/test-automation-best-practices/commit/9ba1dafc11c5a0eeb5f3c33bd7dbc310e0c92e26))
- Add Playwright tests for UI error handling during network failures and update README documentation. ([bbd4b67](https://github.com/jpourdanis/test-automation-best-practices/commit/bbd4b67a903f4c02243040f0317b2d4ed77ee0f7))
- add production server URL and API documentation routes to Vercel configuration ([befe398](https://github.com/jpourdanis/test-automation-best-practices/commit/befe3981b51dbf4ae48852fbf3ede386d2d6f3e0))
- add proxy configuration and install project dependencies. ([d3c162e](https://github.com/jpourdanis/test-automation-best-practices/commit/d3c162e9a2e7acb25c768217094acf84d91a8f0b))
- add rewrites for Swagger UI assets to vercel.json ([426b61b](https://github.com/jpourdanis/test-automation-best-practices/commit/426b61ba27decc484430ba8df97704efb1b1a796))
- Add scheduled nightly builds to the CI workflow and document their implementation and benefits in the README. ([6d48405](https://github.com/jpourdanis/test-automation-best-practices/commit/6d48405080cc0b6123f6c7885d58acd9cb046e1a))
- Add Schemathesis API testing script, implement JSON parsing error handling middleware, and refine OpenAPI schema for color updates. ([a4653f8](https://github.com/jpourdanis/test-automation-best-practices/commit/a4653f8854726aa6b1fc5f95b7b5421180cd3a49))
- add Schemathesis JUnit XML output and upload Allure results artifact. ([a05b32e](https://github.com/jpourdanis/test-automation-best-practices/commit/a05b32ecfa4db990c91b17294c0303ffa3209981))
- Add Schemathesis property-based API tests to CI and expose OpenAPI spec on the server. ([680e414](https://github.com/jpourdanis/test-automation-best-practices/commit/680e414e9092e89a16fd1280a4bde94084303d6f))
- add semantic-release automation for version management ([796184b](https://github.com/jpourdanis/test-automation-best-practices/commit/796184bdd240412be475386eb5ccd4559c51b2d9))
- Add server setup and health check for e2e tests in CI workflow ([8fc36d0](https://github.com/jpourdanis/test-automation-best-practices/commit/8fc36d0fb7f69cbcc0e56e87938b52d381e6c37a))
- add shared package build step to mobile CI and local scripts ([af1f070](https://github.com/jpourdanis/test-automation-best-practices/commit/af1f07060853ce75d893b9ca210c0a07b8107fa3))
- add Snyk security scanning to CI, update regex validation, and harden API input handling ([f52564c](https://github.com/jpourdanis/test-automation-best-practices/commit/f52564ca118576e040e97316d53132c9fe8c06b3))
- Add Swagger UI serving and refine the `UpdateColor` schema to require either `name` or `hex`. ([25882fa](https://github.com/jpourdanis/test-automation-best-practices/commit/25882fa4f815dc480e6e1f99221cb58d777df258))
- add Testcontainers integration tests for MongoDB and update CI pipeline ([5729249](https://github.com/jpourdanis/test-automation-best-practices/commit/5729249ed4cf451a6148d5e49846ef88b44e15f3))
- add Vercel serverless function configuration and database connection handler ([02b19ed](https://github.com/jpourdanis/test-automation-best-practices/commit/02b19ed4145e83f6e8972d3f1cf80ea57816ab1e))
- **api:** add POST /api/reseed endpoint with Bearer token auth ([2bb1dfb](https://github.com/jpourdanis/test-automation-best-practices/commit/2bb1dfb6ce5fcbe3c5210639f4df8d7dc14d4c6b))
- Collect and publish all Playwright traces to GitHub Pages, generating individual viewer links. ([92af1a5](https://github.com/jpourdanis/test-automation-best-practices/commit/92af1a58cf780ae0eeb2b122ff82c501e392f6d4))
- Collect Playwright traces and generate individual viewer links for GitHub Pages. ([729a44d](https://github.com/jpourdanis/test-automation-best-practices/commit/729a44dc4657991b96c6744272cfcc5a8cb14567))
- Configure ESLint for TypeScript/React, integrate it with MegaLinter, and add its reports to .gitignore. ([01d1e73](https://github.com/jpourdanis/test-automation-best-practices/commit/01d1e73cbc9b673a36ccdba9bd21a79f2025b836))
- configure jest coverage reporting and add npm script for CI integration ([0d94a74](https://github.com/jpourdanis/test-automation-best-practices/commit/0d94a743de24adb3a168e5827b355b1ea9913400))
- configure Trivy to output JUnit reports for Allure and upload results as artifacts in CI pipeline ([167ca79](https://github.com/jpourdanis/test-automation-best-practices/commit/167ca79359cf69bcd58ade019174ba21c0be5559))
- disable x-powered-by header and add strict regex validation to color API endpoints ([a453e37](https://github.com/jpourdanis/test-automation-best-practices/commit/a453e37965c2667bf30b5b01cc7ef11c023687fe))
- **e2e:** add error handling and internationalization feature files ([0ad2a82](https://github.com/jpourdanis/test-automation-best-practices/commit/0ad2a8231c8ae8407647541ca64bf8a4654a6c9b))
- Enable `continue-on-error` for test steps, collect and publish traces only on test failure, and explicitly fail the pipeline if any tests fail. ([3ab4bea](https://github.com/jpourdanis/test-automation-best-practices/commit/3ab4beaa4e3e1d341a2214e0b4e1800d61cdf03d))
- Enable fully parallel test execution in Playwright and document sharding with blob report merging in the README. ([7f14659](https://github.com/jpourdanis/test-automation-best-practices/commit/7f14659d9bfbd58c5a60c56765a963fa891ea8ac))
- Enable HAR report generation for Schemathesis tests in CI. ([15352b8](https://github.com/jpourdanis/test-automation-best-practices/commit/15352b85c8645c1187449a19af91e0379c49e3c5))
- enforce alphanumeric characters for color names, updating validation schemas, API tests, and CI configuration. ([5952e2d](https://github.com/jpourdanis/test-automation-best-practices/commit/5952e2daea3233280d2e1a9271d80235d6a0dc08))
- enforce minimum of one property for UpdateColor schema validation ([d7df58f](https://github.com/jpourdanis/test-automation-best-practices/commit/d7df58f7bae1e83dc8a5a8c93f6942bd80ca7fa7))
- enforce stricter validation for color names and add `strict()` to Zod schemas and Swagger definitions ([ff04064](https://github.com/jpourdanis/test-automation-best-practices/commit/ff04064be12d4f02fcbd19fcbfe65d92b18200cd))
- Enhance CI workflow with sharded e2e tests and report merging ([0dcf1a4](https://github.com/jpourdanis/test-automation-best-practices/commit/0dcf1a4fce60eafb13906017122d46527ec7b6af))
- enhance performance testing for UI by adding production-smoke-ui and production-load-ui configurations ([03dd8d8](https://github.com/jpourdanis/test-automation-best-practices/commit/03dd8d831f09cfadaf92c595ee57bc250716e175))
- Enhance Playwright page fixture with detailed console, network, and API logging. ([4ae763c](https://github.com/jpourdanis/test-automation-best-practices/commit/4ae763cd99a1906a57a717dc13aa07b08b738688))
- **eslint:** add ESLint configuration for TypeScript and React Native ([4cdb1fc](https://github.com/jpourdanis/test-automation-best-practices/commit/4cdb1fcc5120b9df4fe7e427b44060534df1da4e))
- export MONGO_URI and add validation for Vercel deployment environment ([bda4860](https://github.com/jpourdanis/test-automation-best-practices/commit/bda486053634f8d20a37d8115160f53092389d60))
- handle MongoDB duplicate key errors in color routes and add coverage ignores for server startup code ([2ebf7d3](https://github.com/jpourdanis/test-automation-best-practices/commit/2ebf7d34d6f988e55eec0ecb885dd2ee38036d93))
- Implement 405 Method Not Allowed handling and refine OpenAPI validation for color properties and 400 error responses. ([3eabd63](https://github.com/jpourdanis/test-automation-best-practices/commit/3eabd63aadfe091310de1682dc049be5a9ef50e1))
- Implement Allure reporting for k6 performance tests, including type definitions, a utility for report generation, and CI workflow integration to upload results. ([6b9d32e](https://github.com/jpourdanis/test-automation-best-practices/commit/6b9d32ea2e9dae0a5af500d39da3bc8945b70022))
- Implement and document an 80% code coverage quality gate in the CI workflow. ([b9b4a94](https://github.com/jpourdanis/test-automation-best-practices/commit/b9b4a9484f2e8bb784d07c6da6ef629279d627ae))
- Implement comprehensive API tests for color endpoints using Jest and Supertest, and configure Stryker for mutation testing. ([b41f035](https://github.com/jpourdanis/test-automation-best-practices/commit/b41f03577a961223e4f7af4cdbdd04a84b5641a0))
- Implement conditional cross-browser testing with a dedicated spec, enhance coverage cleanup logic, and update Docker volumes and README. ([4ba7dd2](https://github.com/jpourdanis/test-automation-best-practices/commit/4ba7dd2f6ff07c1d3f2cee9f76c6822dbc5409d0))
- implement ephemeral E2E testing pipeline against Vercel preview deployments ([f924a48](https://github.com/jpourdanis/test-automation-best-practices/commit/f924a48ac9a87b51c22b403e76418827421f9eb1))
- implement error handling for API requests and disable browser caching for color fetches ([dcc651d](https://github.com/jpourdanis/test-automation-best-practices/commit/dcc651d95b830f3ec3ff6aa54efefdd5deb17cbd))
- Implement frontend unit tests with Jest and React Testing Library, and configure Stryker for mutation testing. ([2c95706](https://github.com/jpourdanis/test-automation-best-practices/commit/2c9570621de66c0256c9f226c54d10579eb73db5))
- implement input validation and prevent modal closure during save in ColorPickerModal ([d2c1d24](https://github.com/jpourdanis/test-automation-best-practices/commit/d2c1d242ce3778f396f2822d4a59a974868196a6))
- implement strict 405 method validation, increase Stryker concurrency, and add comprehensive mutation testing coverage ([9271176](https://github.com/jpourdanis/test-automation-best-practices/commit/9271176ce55b358eb618c699da81c6a9dd3921f8))
- Improve proxy logging and error handling, and configure Docker DNS resolution preference for IPv4. ([9f2c0dc](https://github.com/jpourdanis/test-automation-best-practices/commit/9f2c0dc357401670d2bd1e4e8bee00ee7ad4a27d))
- Improve test reliability by replacing static waits with `waitForResponse` in visual tests and adding `--build` to Docker e2e test commands. ([3cd81d6](https://github.com/jpourdanis/test-automation-best-practices/commit/3cd81d611e699c9babb4cd2a8c176a9032c3f2ca))
- initialize color picker app with core functionality ([2150e89](https://github.com/jpourdanis/test-automation-best-practices/commit/2150e89b017300cfbdbd71248a12a39bba85d744))
- Install server dependencies on the host in CI and remove the redundant `node_modules` volume mount from Docker Compose. ([05a8e40](https://github.com/jpourdanis/test-automation-best-practices/commit/05a8e40be509cbd5227f88372c209d02b5f0e652))
- integrate allure reporter into mobile E2E test suite and update CI artifacts ([64e3dde](https://github.com/jpourdanis/test-automation-best-practices/commit/64e3ddefa89660bfa7b6b97de0a8840ff106bd9a))
- Integrate Allure reports with historical data and flaky test detection, including CI publishing to GitHub Pages. ([369682d](https://github.com/jpourdanis/test-automation-best-practices/commit/369682d8c3beb885a9f9c001491cb45e44285a96))
- Integrate API property-based testing with Schemathesis by enhancing the OpenAPI schema with operation IDs, response links, and name patterns, and documenting its usage in the README. ([5bb0606](https://github.com/jpourdanis/test-automation-best-practices/commit/5bb0606acc1d41965a62d41352034a268629aaa9))
- integrate automated security scanning with npm audit, Trivy, and Playwright audit tests ([1a3576f](https://github.com/jpourdanis/test-automation-best-practices/commit/1a3576fb4df3bf7d0c9a685ac96b3f7bab88917b))
- integrate backend and frontend unit testing into CI pipeline and update documentation ([8fc2ff4](https://github.com/jpourdanis/test-automation-best-practices/commit/8fc2ff4de9b81c209f569199c23f158a55abfb4a))
- integrate BrowserStack SDK and skip non-deterministic Lighthouse audits in remote test runs ([317b663](https://github.com/jpourdanis/test-automation-best-practices/commit/317b663b1af56c5fced9f984e13de3a79f47ec70))
- integrate container vulnerability scanning into CI pipeline and update Playwright base image version ([b11cd6a](https://github.com/jpourdanis/test-automation-best-practices/commit/b11cd6ab9456d9e99e3899b8cc48ecbd0583c70e))
- Integrate k6-faker for test data generation, removing the custom `getRandomNumber` utility and replacing manual random string/hex generation. ([b7d299b](https://github.com/jpourdanis/test-automation-best-practices/commit/b7d299b51ed39302edbba5ff582db0542c8475d0))
- integrate Percy for production-ready visual regression testing and update documentation ([ee18ae7](https://github.com/jpourdanis/test-automation-best-practices/commit/ee18ae7d99ff9dbf9a06b0069572f2858e94192c))
- integrate Snyk security scanning for OSS, code, containers, and IaC into CI and update documentation ([5629d12](https://github.com/jpourdanis/test-automation-best-practices/commit/5629d129d4363a6628cd73b951e7ef378f6f9d79))
- integrate SonarQube analysis with automated test coverage reporting in CI pipeline ([dcfbd10](https://github.com/jpourdanis/test-automation-best-practices/commit/dcfbd10572a1d830f813a3a2e91e84ed7f2e55ed))
- integrate Trivy FS scan results into Allure reporting and include in publish-reports workflow ([2fce6f1](https://github.com/jpourdanis/test-automation-best-practices/commit/2fce6f1a347f0eec87cb6750f61c05a83572e074))
- Introduce API schema validation using Zod on both server and client, and implement an API-first testing strategy in CI. ([39456a4](https://github.com/jpourdanis/test-automation-best-practices/commit/39456a4657b7334bcf9b53eabf5608dfd1108b39))
- Introduce E2E code coverage and visual regression tests, refactor the test suite, and update the README to detail Playwright best practices. ([8e7af85](https://github.com/jpourdanis/test-automation-best-practices/commit/8e7af858647de2251f5aef00ea3e02b9e698e64b))
- Introduce E2E test patterns for Page Object Model, accessibility, network mocking, responsive design, and data-driven testing with corresponding documentation updates. ([87d4e70](https://github.com/jpourdanis/test-automation-best-practices/commit/87d4e7063f758dd73d8a9673167647ade12bb81a))
- Introduce hybrid E2E testing with API-driven state management and UI verification, accompanied by documentation and a docker-compose volume mount. ([ed80437](https://github.com/jpourdanis/test-automation-best-practices/commit/ed80437d894fffbf3d77980229333d2eb46857fc))
- Introduce random data generation with faker.js for E2E tests, including a new example test and updated documentation. ([a93d044](https://github.com/jpourdanis/test-automation-best-practices/commit/a93d044ec0f8a32f225f8ffa90301490e8f5e562))
- log API response bodies for `/api/` requests in UI performance tests. ([bcd85b2](https://github.com/jpourdanis/test-automation-best-practices/commit/bcd85b258283643383a7f1527508caaf2bc16b36))
- Map Gherkin tags to Allure APIs in the Playwright fixture and apply them to the home feature file. ([39a52c1](https://github.com/jpourdanis/test-automation-best-practices/commit/39a52c1322470aadebf0014f37382b1c63a1ff45))
- Mask animated elements in visual regression tests and document the masking technique in the README. ([d1325bc](https://github.com/jpourdanis/test-automation-best-practices/commit/d1325bc4e10257b95468bc695162d3f36dcd17e1))
- Randomize color selection and add a wait in the UI performance test. ([e65544c](https://github.com/jpourdanis/test-automation-best-practices/commit/e65544c430446815bf18e8cb913abb727f76e1f9))
- Re-enable CSS_STYLELINT, apply related style fixes and minor CSS adjustments, and add Docker BuildKit local setup instructions to README. ([5fd1add](https://github.com/jpourdanis/test-automation-best-practices/commit/5fd1adda28ce6e7d91548df1299778112e4a6fc7))
- Refactor CI to merge code coverage from all shards and add a test for empty API response loading state. ([4314bc2](https://github.com/jpourdanis/test-automation-best-practices/commit/4314bc2ed30433d333c0b49b2de0ca45b646d88b))
- Remap Docker container paths in coverage data to host paths before writing to file. ([a6e36f2](https://github.com/jpourdanis/test-automation-best-practices/commit/a6e36f224fb230f4fec2e7909a8d38f61ddd76c0))
- **security:** add comprehensive security E2E tests and improve error handling ([c10d809](https://github.com/jpourdanis/test-automation-best-practices/commit/c10d809c5b242bbf3490aa6801ef391917864d52))
- Standardize color name casing and URL encoding in E2E tests and add a `docker:up` script. ([e190307](https://github.com/jpourdanis/test-automation-best-practices/commit/e190307fbf53dcd5a8c8c7138ddf81df561e920d))
- update API_URL and BASE_URL assignments for improved fallback logic ([8c84500](https://github.com/jpourdanis/test-automation-best-practices/commit/8c84500b5fccc3b765a0c3f834245aa68fdae5a4))
- update BrowserStack and CI workflows to use dynamic PRODUCTION_URL for performance testing ([c0b6e49](https://github.com/jpourdanis/test-automation-best-practices/commit/c0b6e49c1012e678a43f847882f4af06f18478e5))
- update BrowserStack workflow to enforce job dependencies for visual regression and performance testing ([c0b81bf](https://github.com/jpourdanis/test-automation-best-practices/commit/c0b81bf875cf2cf82d2a710cfe94c7a8f88bfba2))
- update ColorPickerModal to use localized strings for labels and error messages ([2fba2cd](https://github.com/jpourdanis/test-automation-best-practices/commit/2fba2cd4849194e93b65c6d5496add8b22a0d2ea))
- update k6 test configurations with detailed descriptions and improved load testing parameters for production and local scenarios ([cbaaac2](https://github.com/jpourdanis/test-automation-best-practices/commit/cbaaac2fb3a78b7137a3ecd26020e058e43e974f))
- wire mobile app to @color-app/shared package ([e4a2bbd](https://github.com/jpourdanis/test-automation-best-practices/commit/e4a2bbd958b24a3996bc7eab5f6d21faada6a908))

### Performance Improvements

- implement caching for Playwright browsers in BrowserStack workflows to optimize build times ([fee3fb9](https://github.com/jpourdanis/test-automation-best-practices/commit/fee3fb953816b05431341cf9c54c5b4faabd987c))
- optimize k6 browser configuration and update CI workflow to support headless execution via dbus-run-session ([1170db5](https://github.com/jpourdanis/test-automation-best-practices/commit/1170db57019a4efaeb415748e1d33fddc4260ade))
