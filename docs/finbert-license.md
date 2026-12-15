# FinBERT License Notice

**Model:** `ProsusAI/finbert` (FinBERT for financial sentiment analysis)

**Current Usage:** Sentiment classification in the SMART project's `arimax` model pipeline. News articles are classified as positive/negative/neutral and used as exogenous regression features.

**License Source:** The model is hosted on Hugging Face at https://huggingface.co/ProsusAI/finbert

**License Terms (as listed on Hugging Face):**
- The model is released for **research and non-commercial use**.
- Commercial use requires separate permission from the copyright holders (Prosus Ventures / Prosus AI).
- The model weights and code are provided "as-is" without warranty.

**Project Classification:** SMART is currently intended for **research and educational purposes only**, as stated in the `README.md` disclaimer:
> **Disclaimer:** Predictions produced by SMART are statistical estimates for research and educational purposes only. They are **not** investment advice.

**Required Verification Before Commercial Release:**
1. Contact Prosus Ventures or the Hugging Face model maintainers to obtain an explicit commercial license if the project will be used beyond personal research.
2. Alternatively, replace FinBERT with a differently licensed model (e.g., distilled sentiment models with MIT/Apache 2.0 licenses).
3. Document the license change in `docs/` and update any downstream dependents.

**Risk if Unverified:** Using a research-only model in a commercial or production-facing context may constitute copyright infringement or license violation. The SMART team should resolve this before any deployment outside a personal research environment.

**Mitigation (short-term):** Add a runtime guard in `ml-service/src/config/env.ts` that logs a warning at startup if `FINNHUB_API_KEY` is set but the FinBERT license status is unverified, reminding the operator of the requirement.
