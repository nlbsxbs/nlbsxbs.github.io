---
title: Hexo icarus主题写Markdown高级用法
date: 2022-07-24 13:40:32
updated: 2022-07-24
categories:
  - 博客
tags:
  - hexo
  - markdown
  - icarus
---

##  代码块折叠

默认代码折叠方式在主题配置文件_config.icarus.yml的 Article related configurations配置里面，具体参数为fold："folded",或"unfolded"，默认值为folded折叠代码块。
这种方式会使得所有文章都按照设置的方式模式对代码块进行处理，有时代码少我们不打算折叠，有时代码多我们想折叠，可以用下面的方式来实现：

### 在Markdown代码块语法后面加入 >folded 或 >unfolded

由于_config.icarus.yml配置了fold: unfolded,故下面用实现折叠

```js 折叠代码块 >folded
    if (typeof $.fn.justifiedGallery === 'function') {
        if ($('.justified-gallery > p > .gallery-item').length) {
            $('.justified-gallery > p > .gallery-item').unwrap();
        }
        $('.justified-gallery').justifiedGallery();
    }
```
