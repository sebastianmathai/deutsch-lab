# Content authoring

Copy an object in src/content/topics.json. Give it a permanent lowercase alphanumeric id. Set title, english, level, category, difficulty, suggested minutes, related topics and prerequisites. Keep bilingual fields in English then German order. Supply a summary, explanatory rule, exception, visual identifier, review status, content version and source references. Source A2.20 means PDF page 20 of the A2 book. Use Original with an empty source list for independent additions. Store only approved public wording. Mark draft work outside the release catalog.

Each example has an immutable numeric key, text before and after the tested span, correct word or phrase, an incorrect alternative and English meaning. Preserve spaces in before and after. Use five or more distinct contexts. Never renumber keys. The generator in src/content/index.ts creates IDs from topic, key and format. The same sentence can support several formats. Add a format to the schema, generator and quiz renderer only when the existing interaction types cannot represent it.

Check each completed sentence aloud. Test the distractor against every plausible subject, tense and case. Specify number, article type or register if needed. Add accepted alternatives for constrained rewrites. Leave genuinely open answers self-assessed. Verify that page hints actually support the explanation. Record unresolved alternatives in the private review file.

Run `npm run content:validate`, `npm run content:coverage`, `npm test` and the browser suite. The validator checks structures, unique identifiers, graph links and answer membership. A human German-language review remains necessary to confirm whether every exercise is natural and unambiguous.
