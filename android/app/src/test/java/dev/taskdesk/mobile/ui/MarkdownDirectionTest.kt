package dev.taskdesk.mobile.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** Right-to-left text in the chat's Markdown (TextDir, .claude/rules/text-direction.md), as on the web and the iPhone. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class MarkdownDirectionTest {
    @get:Rule
    val compose = createComposeRule()

    private fun show(md: String, card: Boolean = false) = compose.setContent {
        DreamshiftTheme { Box(Modifier.width(360.dp).testTag("box")) { Markdown(md, Modifier.fillMaxWidth(), card = card) } }
    }

    private fun bounds(text: String) = compose.onNodeWithText(text, substring = true, useUnmergedTree = true).getUnclippedBoundsInRoot()

    private fun box() = compose.onNodeWithTag("box").getUnclippedBoundsInRoot()

    @Test
    fun `an Arabic paragraph sits on the right, an English one stays on the left`() {
        show("وجدت السبب.\n\nThe fix is small.")
        assertEquals(box().right.value, bounds("وجدت السبب").right.value, 0.5f)
        assertEquals(box().left.value, bounds("The fix is small").left.value, 0.5f)
    }

    @Test
    fun `code at the start of a paragraph does not count`() {
        show("`web/App.tsx` هو الملف")
        assertEquals(box().right.value, bounds("هو الملف").right.value, 0.5f)
    }

    @Test
    fun `an Arabic step has its number on the right`() {
        show("1. افتح الملف\n2. شغّل الاختبار", card = true)
        assertTrue(bounds("1.").left >= bounds("افتح الملف").right)
    }

    @Test
    fun `an English step keeps its number on the left`() {
        show("1. Open the file\n2. Run the test", card = true)
        assertTrue(bounds("1.").right <= bounds("Open the file").left)
    }

    @Test
    fun `an English step in an Arabic list stays on the list's side, its full stop at its end`() {
        show("1. افتح الملف\n2. Run `pnpm test` first.", card = true)
        assertEquals(bounds("1.").right.value, bounds("2.").right.value, 0.5f)
        assertTrue(bounds("2.").left >= bounds("\u2066Run pnpm test first.\u2069").right)
    }

    @Test
    fun `an Arabic step in an English list stays on the left`() {
        show("1. Open the file\n2. شغّل الاختبار.", card = true)
        assertEquals(bounds("1.").left.value, bounds("2.").left.value, 0.5f)
        assertTrue(bounds("2.").right <= bounds("\u2067شغّل الاختبار.\u2069").left)
    }

    @Test
    fun `an Arabic callout sits on the right, the letters of its marker do not count`() {
        show("> [!WARNING]\n> هذا يغيّر الإعداد", card = true)
        val t = bounds("هذا يغيّر الإعداد")
        assertTrue(box().right - t.right < t.left - box().left)
    }

    @Test
    fun `an English callout stays on the left`() {
        show("> [!WARNING]\n> This changes it", card = true)
        val t = bounds("This changes it")
        assertTrue(t.left - box().left < box().right - t.right)
    }

    @Test
    fun `a copy line in an Arabic step keeps the code on the left and Copy on the right`() {
        show("1. `npm test` (شغّل الاختبار)", card = true)
        assertTrue(bounds("1.").left >= bounds("npm test").right)
        assertTrue(bounds("npm test").right <= bounds("Copy").left)
    }

    @Test
    fun `an item keeps its list's side, its full stop at its end, and code in a right-to-left line reads left to right`() {
        // The mark keeps the bullet on the list's side; the isolate keeps the item's own order ("first." ends with ".").
        val ar = Md.inline("- انقل `save()` إلى الداخل.\n- Run `pnpm test` first.", Color.Blue).text
        assertEquals("• انقل \u2066save()\u2069 إلى الداخل.\n\u200F• \u2066Run pnpm test first.\u2069", ar)
        val en = Md.inline("- Open `web/App.tsx`.\n- انقل `save()` إلى الداخل.", Color.Blue).text
        assertEquals("• Open web/App.tsx.\n\u200E• \u2067انقل \u2066save()\u2069 إلى الداخل.\u2069", en)
        // A task box is not a letter: a ticked Arabic item stays in its Arabic list, with no mark.
        assertEquals("• افتح الملف.\n• [x] شغّل الاختبار.", Md.inline("- افتح الملف.\n- [x] شغّل الاختبار.", Color.Blue).text)
        // English alone is drawn as before: no marks.
        assertEquals("• Move save()?", Md.inline("- Move `save()`?", Color.Blue).text)
    }

    @Test
    fun `an English cell in an Arabic table keeps its full stop at its end`() {
        val ar = Md.inline("| الملف | التغيير |\n| --- | --- |\n| web/App.tsx | نقل سطر |\n| الحالة | Ready. |\n| `save()` | Ready. |", Color.Blue).text
        assertEquals("| الملف | التغيير |\n| --- | --- |\n| \u2066web/App.tsx\u2069 | نقل سطر |\n| الحالة | \u2066Ready.\u2069 |\n| \u2066save()\u2069 | \u2066Ready.\u2069 |", ar)
        // An Arabic cell in an English table, the other way round; a bar in code is no cell.
        assertEquals("| File | \u2067تم.\u2069 |\n| a|b | 3 files |", Md.inline("| File | تم. |\n| `a|b` | 3 files |", Color.Blue).text)
        // English alone is drawn as before.
        assertEquals("| File | Ready. |", Md.inline("| File | Ready. |", Color.Blue).text)
    }
}
