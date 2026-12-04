# Names and pictures

A plugin for D'thorga Companion whose jobs ask AI services, to copy from. **It holds no key and goes nowhere online**: its plan says what
to ask, the Companion shows that with a price of its own, and asks once you say yes.

| Job | What it asks for | What it costs |
| --- | --- | --- |
| **Think of ten names** | Words, from the AI service you chose in **Settings**, **AI** | Nothing with a model on your own computer |
| **Draw three pictures to pick from** | Three pictures, from fal or OpenAI, with your own key there | The most it can be is shown before you say yes |

How a plan asks is in [Making a plugin](https://github.com/phobos-dthorga/phobos-companion/blob/main/docs/plugin-authors.md#asking-ai-services).
To try it with nothing asked and nothing spent: `python -m phobos_modkit plugins try examples/plugin-asks-ai make names --do --into made`.
