package dev.taskdesk.mobile

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Text direction: every case of web/bidi.cases.json (web/bidi.test.ts and the iPhone run them too). */
class TextDirTest {
    private val cases = Json.parseToJsonElement(javaClass.classLoader!!.getResource("bidi.cases.json")!!.readText()).jsonObject

    private fun check(list: JsonArray, key: String, rule: (String) -> TextDir.Dir?) {
        assertTrue(list.size > 5)
        for (c in list) {
            val o = c.jsonObject
            val want = o["dir"]?.jsonPrimitive?.contentOrNull?.let { if (it == "rtl") TextDir.Dir.RTL else TextDir.Dir.LTR }
            assertEquals(o["name"]!!.jsonPrimitive.content, want, rule(o[key]!!.jsonPrimitive.content))
        }
    }

    @Test fun directions() = check(cases["directions"]!!.jsonArray, "text", TextDir::of)

    @Test fun markdown() = check(cases["markdown"]!!.jsonArray, "md", TextDir::ofMarkdown)
}
