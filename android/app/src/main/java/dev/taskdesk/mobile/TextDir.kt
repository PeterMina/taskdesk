package dev.taskdesk.mobile

/**
 * Text direction (web/bidi.ts, .claude/rules/text-direction.md): Arabic, Hebrew, Persian and Urdu read right to left.
 * A text takes the direction of its first letter, the "first strong character" rule of HTML's dir="auto"; digits, signs
 * and emoji have none. In Markdown, code, a link's address and a task box do not count, so a reply that starts with
 * `web/App.tsx` and goes on in Arabic reads right to left. The same rule as the web and the iPhone: all three run the
 * cases of web/bidi.cases.json (TextDirTest).
 */
object TextDir {
    enum class Dir { LTR, RTL }

    private const val LRM = 0x200E
    private const val RLM = 0x200F
    private const val ALM = 0x061C

    /** A letter of a script written right to left: Unicode's right-to-left blocks (Hebrew to Arabic Extended-A, their
     *  presentation forms, and the right-to-left areas of the supplementary planes, Adlam and Hanifi Rohingya among them). */
    fun rtlLetter(cp: Int) = cp in 0x0590..0x08FF || cp in 0xFB1D..0xFDFF || cp in 0xFE70..0xFEFF ||
        cp in 0x10800..0x10FFF || cp in 0x1E800..0x1EFFF

    /** The direction of a text: that of its first letter or direction mark; null when it has none. */
    fun of(text: CharSequence): Dir? {
        var i = 0
        while (i < text.length) {
            val cp = Character.codePointAt(text, i)
            if (cp == LRM) return Dir.LTR
            if (cp == RLM || cp == ALM) return Dir.RTL
            if (Character.isLetter(cp)) return if (rtlLetter(cp)) Dir.RTL else Dir.LTR
            i += Character.charCount(cp)
        }
        return null
    }

    private val TASK_BOX = Regex("^(\\s*(?:[-*+]|\\d{1,3}[.)])\\s+)\\[[ xX]]", RegexOption.MULTILINE)
    private val CODE = Regex("(`+)[^`]*?\\1")
    private val LINK_TARGET = Regex("]\\([^)\\s]*\\)")

    /** The direction of a block of Markdown: code, a link's address and a task box do not count. */
    fun ofMarkdown(src: String): Dir? = of(src.replace(TASK_BOX, "\$1").replace(CODE, " ").replace(LINK_TARGET, "]"))

    /** A direction mark: put first on a line, it gives the line that direction (an item that keeps its list's side). */
    fun mark(d: Dir) = if (d == Dir.RTL) "\u200F" else "\u200E"

    /** Opens an isolate in that direction (RLI or LRI); [PDI] closes it. Text inside keeps its own order, so the full
     *  stop of an English item in an Arabic list stays at its end. */
    fun isolate(d: Dir) = if (d == Dir.RTL) "\u2067" else "\u2066"
    const val PDI = "\u2069"
}
