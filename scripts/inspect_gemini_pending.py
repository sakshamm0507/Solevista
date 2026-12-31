import gemini_batch as g
from selenium.webdriver.common.by import By

d = g.connect_browser(g.PROFILE_DIR, 9222)
for h in d.window_handles:
    d.switch_to.window(h)
    if d.current_url == g.NEW_CHAT_URL:
        break
print("url", d.current_url)
print("pending", g.attachment_count(d))
print("loading", len(d.find_elements(By.CSS_SELECTOR, 'gem-media-attachment .gem-attachment-content.loading')))
print("button", [(e.get_attribute('aria-disabled'), e.is_enabled()) for e in d.find_elements(By.CSS_SELECTOR, 'button[aria-label="Send message"]')])
print("editor", [e.text for e in d.find_elements(By.CSS_SELECTOR, g.EDITOR_SELECTOR)])
g.close_browser(d)
