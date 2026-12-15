module.exports = config => config.set({
  frameworks: ['jasmine', '@angular-devkit/build-angular'],
  plugins: [
    require('karma-jasmine'),
    require('karma-chrome-launcher'),
    require('karma-coverage'),
    require('@angular-devkit/build-angular/plugins/karma')
  ],
  reporters: ['progress'],
  coverageReporter: {
    dir: require('node:path').join(__dirname, 'coverage', 'hrms-portal-ui'),
    subdir: '.',
    reporters: [{ type: 'lcovonly' }, { type: 'text-summary' }]
  }
});
