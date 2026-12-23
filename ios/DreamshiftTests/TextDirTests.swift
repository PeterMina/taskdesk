import XCTest
@testable import Dreamshift

/// Text direction: every case of web/bidi.cases.json, the same cases web/bidi.test.ts and Android's TextDirTest run.
final class TextDirTests: XCTestCase {
    struct Cases: Decodable { var directions: [Case]; var markdown: [Case] }
    struct Case: Decodable {
        var name: String
        var text: String?
        var md: String?
        var dir: String?
    }

    private func cases() throws -> Cases {
        let url = try XCTUnwrap(Bundle(for: TextDirTests.self).url(forResource: "bidi.cases", withExtension: "json"))
        return try JSONDecoder().decode(Cases.self, from: Data(contentsOf: url))
    }

    private func want(_ c: Case) -> TextDir? { c.dir.map { $0 == "rtl" ? .rtl : .ltr } }

    func testDirections() throws {
        let all = try cases().directions
        XCTAssertGreaterThan(all.count, 5)
        for c in all { XCTAssertEqual(TextDir.of(try XCTUnwrap(c.text, c.name)), want(c), c.name) }
    }

    func testMarkdown() throws {
        let all = try cases().markdown
        XCTAssertGreaterThan(all.count, 5)
        for c in all { XCTAssertEqual(TextDir.ofMarkdown(try XCTUnwrap(c.md, c.name)), want(c), c.name) }
    }

    func testCodeIsIsolatedLeftToRight() {
        XCTAssertEqual(TextDir.isolatingCode("انقل `save()` الآن"), "انقل \u{2066}`save()`\u{2069} الآن")
        // Each line by its own first letter; English is left as it is.
        XCTAssertEqual(TextDir.isolatingCode("Note:\nانقل `save()` الآن"), "Note:\nانقل \u{2066}`save()`\u{2069} الآن")
        XCTAssertEqual(TextDir.isolatingCode("Move `save()` now"), "Move `save()` now")
    }

    func testBlockDirection() {
        let list = Markdown.Block.list([.init(marker: "•", level: 0, text: "`npm test`"), .init(marker: "•", level: 0, text: "شغّل الاختبار")])
        XCTAssertEqual(Markdown.direction(of: list), .rtl)
        XCTAssertEqual(Markdown.direction(of: .quote([.paragraph("Note: nothing changed yet.")])), .ltr)
        XCTAssertEqual(Markdown.direction(of: .table(["الملف", "Change"], [["web/App.tsx", "نقل"]])), .rtl)
        XCTAssertNil(Markdown.direction(of: .code("print(1)")))
        // A card draws a callout's "[!WARNING]" as an icon: its letters do not count.
        XCTAssertEqual(Markdown.direction(of: .quote([.paragraph("[!WARNING]\nهذا يغيّر الإعداد")]), card: true), .rtl)
        XCTAssertEqual(Markdown.direction(of: .quote([.paragraph("[!NOTE]"), .paragraph("هذا يغيّر الإعداد")]), card: true), .rtl)
        XCTAssertEqual(Markdown.direction(of: .quote([.paragraph("[!WARNING]\nThis changes the setting")]), card: true), .ltr)
        // A task box is not a letter, also in a numbered item.
        XCTAssertEqual(Markdown.direction(of: .list([.init(marker: "1.", level: 0, text: "[x] افتح الملف")])), .rtl)
    }

    func testListMarker() {
        XCTAssertEqual(TextDir.listMarker("1.", rtl: true), "\u{200F}1.")
        XCTAssertEqual(TextDir.listMarker("1.", rtl: false), "1.")
        XCTAssertEqual(TextDir.listMarker("•", rtl: true), "•")
    }
}
