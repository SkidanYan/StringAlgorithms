const gulp = require('gulp');
const fileInclude = require('gulp-file-include');
const sass = require('gulp-sass')(require('sass'));
const browserSync = require('browser-sync').create();
const esbuild = require('esbuild');
const fs = require('node:fs/promises');
const path = require('node:path');
const { Transform } = require('node:stream');

const outputDirectory = path.resolve(__dirname, 'dist');

// Очистка сборки
function clean() {
    return fs.rm(outputDirectory, {
        recursive: true,
        force: true
    });
}

// Сборка HTML
function html() {
    return gulp.src([
        'src/pages/**/*.html',
        '!src/pages/**/_*.html'
    ])
        .pipe(fileInclude({
            prefix: '@@',
            basepath: path.join(__dirname, 'src')
        }))
        .pipe(new Transform({
            objectMode: true,
            transform(file, encoding, callback) {
                file.path = path.join(
                    file.base,
                    path.basename(file.path)
                );

                callback(null, file);
            }
        }))
        .pipe(gulp.dest(outputDirectory));
}

// Компиляция SCSS
function styles() {
    return gulp.src('src/scss/main.scss')
        .pipe(sass())
        .pipe(gulp.dest(path.join(outputDirectory, 'css')))
        .pipe(browserSync.stream());
}

// Компиляция TypeScript
function scripts() {
    return esbuild.build({
        entryPoints: ['src/ts/main.ts'],
        bundle: true,
        outfile: path.join(outputDirectory, 'js', 'main.js'),
        format: 'esm',
        target: 'es2020',
        sourcemap: true
    });
}

// Копирование изображений
function images() {
    return gulp.src('src/images/**/*', {
        encoding: false,
        allowEmpty: true
    })
        .pipe(gulp.dest(path.join(outputDirectory, 'images')));
}

// Копирование шрифтов
function fonts() {
    return gulp.src('src/fonts/**/*', {
        encoding: false,
        allowEmpty: true
    })
        .pipe(gulp.dest(path.join(outputDirectory, 'fonts')));
}

// Локальный сервер
function serve(done) {
    browserSync.init({
        server: outputDirectory,
        port: 3000,
        open: false
    }, done);
}

// Обновление браузера
function reload(done) {
    browserSync.reload();
    done();
}

// Отслеживание изменений
function watchFiles(done) {
    gulp.watch('src/**/*.html', gulp.series(html, reload));
    gulp.watch('src/**/*.scss', styles);
    gulp.watch('src/**/*.ts', gulp.series(scripts, reload));
    gulp.watch('src/images/**/*', gulp.series(images, reload));
    gulp.watch('src/fonts/**/*', gulp.series(fonts, reload));

    done();
}

// Задачи сборки
const build = gulp.series(
    clean,
    gulp.parallel(html, styles, scripts, images, fonts)
);

const dev = gulp.series(build, serve, watchFiles);

exports.clean = clean;
exports.html = html;
exports.styles = styles;
exports.scripts = scripts;
exports.images = images;
exports.fonts = fonts;
exports.build = build;
exports.dev = dev;
exports.default = dev;