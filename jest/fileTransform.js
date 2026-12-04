// Static asset imports (e.g. `import logo from './logo.svg'`) resolve to the
// file name in tests, matching what react-scripts' Jest config did.
const path = require('node:path')

module.exports = {
  process(_src, filename) {
    return { code: `module.exports = ${JSON.stringify(path.basename(filename))};` }
  }
}
