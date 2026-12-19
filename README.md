# Mage2Expert Image Hotspots & Quickview – Hyvä Compatibility

Makes [Mage2Expert Image Hotspots & Quickview](https://magentoexpert.co.in/extensions/hot-spot.html) work on stores that use the [Hyvä Theme](https://www.hyva.io/).

The base module stays responsible for all features: hotspot images and points, the admin editor, placements
(widget, CMS, home and category pages), product gallery hotspots, tooltip content, click actions, Quick View
settings and styles. Its storefront scripts are RequireJS / jQuery widgets and its styles are Luma LESS, which this
module replaces on Hyvä with one small vanilla JavaScript module and Tailwind-built CSS that use the same markup,
configuration and style settings:

- **Hotspot images** (widgets, CMS pages, home and category placements): dots with pulse, shapes and icons,
  product / text / CMS block tooltips on hover, click or tap with automatic placement, mobile dot positions.
- **Click actions**: Quick View, product page, CMS block popup and custom URL.
- **Quick View**: the product page in a popup (iframe) with the base module's size, colours and preloader.
  Add to Cart stays in the popup and refreshes the mini cart behind it; "after add to cart" (stay / close / go
  to cart), links and other forms open in the page behind. The Quick View display options (SKU, reviews, short
  description, social and wishlist / compare, tabs, related, up-sells, main image only) are applied to the Hyvä
  product page.
- **Product gallery hotspots**: dots over the matching image of the Hyvä product gallery, including configurable
  option images and the full screen view.
- **Tooltip Add to Cart** for simple products, posted the Hyvä way.
- No RequireJS, jQuery or Luma styles are loaded on Hyvä.

## Requirements

- Magento Open Source / Adobe Commerce 2.4.4 or later, PHP 8.1 – 8.5
- [Mage2Expert Image Hotspots & Quickview](https://magentoexpert.co.in/extensions/hot-spot.html) (`mage2expert/module-hot-spot`) 1.x
- Hyvä Theme 1.3 or later

## Installation

```bash
composer require mage2expert/hyva-compat-hot-spot
bin/magento setup:upgrade
bin/magento cache:flush
```

Rebuild your Hyvä theme's styles afterwards (`npm run build` in `web/tailwind` of your theme). In production
mode also deploy the static files (`bin/magento setup:static-content:deploy`).

## Support

Magento Expert – <https://magentoexpert.co.in> – sukumargorai@gmail.com
