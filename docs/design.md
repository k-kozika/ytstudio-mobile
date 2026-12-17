# Design and limitations

- The script sets `viewport` to `width=device-width, initial-scale=1, viewport-fit=cover` and allows zooming. At 100% zoom, it uses the height and position of `visualViewport` along with the safe area insets.
- The script uses Studio's `shouldAutoCollapseLeftNav()` and manual menu controls. At widths up to 1023px, it removes the collapsed icon rail and the space reserved for it. It waits for the closing animation to finish before hiding the menu so the click that follows a tap can reach the original link.
- The script watches for DOM changes to handle page transitions and content that loads later. It reuses Studio's video rows and editor components. The timeline's coordinate origin stays 135px from the left edge.
- The script makes no network requests of its own, accesses no credentials, and stores no persistent data. Saving, publishing, and starting a live stream follow Studio's usual behavior when you use its buttons.
- Page structure and available actions vary with Studio's staged rollouts, channel permissions, and video type. If a link or touch control doesn't respond, note the screen, browser, viewport width, orientation, and steps to reproduce the issue. There's no need to share HAR files or account information.
