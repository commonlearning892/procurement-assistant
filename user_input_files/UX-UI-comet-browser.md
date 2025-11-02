# Perplexity Comet Browser — UX/UI Philosophy & Experience Blueprint

---

## 1. Human-Centered Design Principles
- **Curiosity-Driven Flow**: Core experience is built around “Ask, Understand, Act” rather than traditional tab hoarding. Every interaction encourages curiosity, active questioning, and deeper exploration.
- **Ambient AI Presence**: AI exists as a non-intrusive helper, always ready but never blocking the main content. Assistant is docked in a panel/sidebar, not as a modal or hard overlay.
- **Progressive Disclosure**: Advanced features (automation, integrations) are revealed only as users progress; first use emphasizes natural Q&A, summary, and research flows.
- **Minimized User Friction**: Key AI workflows (summarize, compare, automate, research) are single-click or one-prompt-then-done. All basic browser actions (tabs, bookmarks, navigation) remain frictionless.

---

## 2. Layout & Visual Hierarchy
- **Chromium Native Foundation**: Main browsing pane retains familiarity of Chrome/Edge — with a modern material/flat visual style (light and dark modes). All elements are accessible via keyboard as well as mouse/touch.
- **Assistant Panel**: Sits as a collapsible right-side panel. Smooth animated transitions. Separate history for each tab; context is shown visually.
- **Minimal Distraction**: No persistent popovers or banners. Notifications use toast-style banners, actionable but instantly dismissible. No floating AI icons atop main content.
- **Customizability**: User can set assistant visibility, dock position, and hotkey triggers. Custom color themes, font scaling and screen reader support.

---

## 3. UI Patterns & Microinteractions
- **One-Click Summarize/Ask**: Page-level AI actions (summarize, compare, explain, translate) visible as floating action buttons and accessible by context menu. Always-cite sources inline.
- **Quick Actions Palette**: Command+K or Ctrl+K launches a palette for all AI and browser commands. Respects user intent (ask, act, or explain this page).
- **Contextual Suggestions**: As user interacts (copy text, select price, read an email), AI assistant suggests actions (“compare prices,” “summarize this”, “cross-reference sources”).
- **Tab Intelligence**: Tabs can be grouped by topic (auto-named by AI) and merged; AI can clarify which research thread or topic each tab belongs to.

---

## 4. User Agency & Feedback
- **Actions Always Undoable**: Automated actions (form submits, calendar events, drafted emails) always surface an “Undo” and a log. User can see and break-down multi-step AI-proposed flows.
- **Privacy Controls Embedded**: Data and consent banners are styled as compact, visually clear dialogs—not modals, not hidden in settings. Visual privacy timeline lets users see/rollback/clear agentic actions.
- **Progressive Assistance**: As the user grows, more sophisticated AI workflows become apparent (“Try comparing sources”, “Set up a research project”).
- **Trust-First Messaging**: Every AI or automation action is transparent: why it’s suggested, what it can do, and user consent are visually prominent but never scolding.

---

## 5. Accessibility & Inclusivity
- **Voice-first support** for all major actions. Accessibility audit screens for color blindness, screen readers, keyboard navigation.
- **Internationalization**: Translate UI, not just content. RTL and international fonts, along with advanced input method editors for global users.

---

## 6. End-to-End Example Journeys
- **Morning Briefing**: On opening browser, user is shown a single timeline card with daily meeting summaries, brief news, and schedule. AI can summarize unread emails, calendar, and upcoming deadlines.
- **Research Project Flow**: User starts research, opens multiple tabs; tabs are grouped and labeled automatically. User asks “build me a summary of all new information on this topic.” AI returns a comprehensive, source-cited brief; user can export or share directly.
- **Task Automation**: User visits government form. AI pre-fills based on profile (with opt-in), guides user through submission steps, and offers one-click download of all filled data.

---

## 7. Change Management
- **Regular UX Review** with advisory panel: power users, accessibility consultants, and privacy experts. User feedback in the browser leads to continuous improvement.

---

## 8. Summary
Comet’s user experience is a blend of aggressive simplicity, intelligence, and relentless user empowerment. AI is central but never oblique; user choice and trust are always the priority.