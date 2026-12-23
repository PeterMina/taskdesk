import Foundation

/// Text direction (web/bidi.ts, .claude/rules/text-direction.md): Arabic, Hebrew, Persian and Urdu read right to left.
/// A text takes the direction of its first letter, the "first strong character" rule of HTML's dir="auto"; digits, signs
/// and emoji have none. In Markdown, code, a link's address and a task box do not count, so a reply that starts with
/// `web/App.tsx` and goes on in Arabic reads right to left. The same rule as the web and Android: all three run the
/// cases of web/bidi.cases.json (TextDirTests).
enum TextDir: Equatable {
    case ltr, rtl

    /// A letter of a script written right to left: Unicode's right-to-left blocks (Hebrew to Arabic Extended-A, their
    /// presentation forms, and the right-to-left areas of the supplementary planes, Adlam and Hanifi Rohingya among them).
    static func rtlLetter(_ v: UInt32) -> Bool {
        (0x0590...0x08FF).contains(v) || (0xFB1D...0xFDFF).contains(v) || (0xFE70...0xFEFF).contains(v)
            || (0x10800...0x10FFF).contains(v) || (0x1E800...0x1EFFF).contains(v)
    }

    /// The direction of a text: that of its first letter or direction mark; nil when it has none.
    static func of(_ text: String) -> TextDir? {
        for u in text.unicodeScalars {
            switch u.value {
            case 0x200E: return .ltr
            case 0x200F, 0x061C: return .rtl
            default:
                switch u.properties.generalCategory {
                case .uppercaseLetter, .lowercaseLetter, .titlecaseLetter, .modifierLetter, .otherLetter:
                    return rtlLetter(u.value) ? .rtl : .ltr
                default: continue
                }
            }
        }
        return nil
    }

    private static let taskBox = try! NSRegularExpression(pattern: "^(\\s*(?:[-*+]|\\d{1,3}[.)])\\s+)\\[[ xX]\\]", options: .anchorsMatchLines)
    private static let code = try! NSRegularExpression(pattern: "(`+)[^`]*?\\1")
    private static let linkTarget = try! NSRegularExpression(pattern: "\\]\\([^)\\s]*\\)")

    private static func replacing(_ re: NSRegularExpression, in s: String, with template: String) -> String {
        re.stringByReplacingMatches(in: s, range: NSRange(s.startIndex..., in: s), withTemplate: template)
    }

    /// The direction of a block of Markdown: code, a link's address and a task box do not count.
    static func ofMarkdown(_ src: String) -> TextDir? {
        of(replacing(linkTarget, in: replacing(code, in: replacing(taskBox, in: src, with: "$1"), with: " "), with: "]"))
    }

    /// Markdown with the code spans of each right-to-left line isolated left to right (LRI … PDI), so `save()` keeps its
    /// brackets. A line reads in the direction of its first letter; a line with none (only code) in that of the whole text.
    static func isolatingCode(_ src: String) -> String {
        guard src.contains("`") else { return src }
        let whole = ofMarkdown(src)
        return src.components(separatedBy: "\n").map { line in
            (ofMarkdown(line) ?? whole) == .rtl ? replacing(code, in: line, with: "\u{2066}$0\u{2069}") : line
        }.joined(separator: "\n")
    }

    /// A list item's number has no letter, so on its own it reads left to right: in a right-to-left list a mark in front
    /// puts its full stop on the left, as on Android. A bullet or a task box stays as it is.
    static func listMarker(_ marker: String, rtl: Bool) -> String { rtl && marker.hasSuffix(".") ? "\u{200F}" + marker : marker }
}
