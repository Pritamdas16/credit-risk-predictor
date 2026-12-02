# Credit Risk Predictor

**Live demo:** https://credit-risk-predictor-9tgg.onrender.com

> The demo runs on Render's free plan, so the first load after a period of inactivity can take about a minute.

A web app that estimates the probability that a loan applicant will default. A gradient-boosted model (XGBoost) is served through a FastAPI backend, with a custom interface that shows the result on an animated risk gauge.

> Add a screenshot here: `![App screenshot](docs/screenshot.png)`

## Features

- Predicts default probability from 11 applicant and loan details
- Classifies each application as **High Risk** or **Low Risk** using a tuned decision threshold
- Animated gauge that marks where the probability sits relative to the cutoff
- Input validation on both the client (browser) and the server (Pydantic)
- Single deployable service: the API and the UI are served from the same app

## Tech stack

| Layer | Tools |
|---|---|
| Model | XGBoost, scikit-learn, pandas |
| Backend | FastAPI, Pydantic, Uvicorn |
| Frontend | HTML, CSS, vanilla JavaScript |
| Hosting | Render |

## How it works

```
Browser form  ->  POST /predict (JSON)  ->  Pydantic validation
                                                   |
                                                   v
              Gauge + verdict  <-  JSON response  <-  DataFrame -> model.predict_proba
                                                   |
                                                   v
                                      probability >= threshold ?
                                        High Risk : Low Risk
```

1. The user fills in the form. `loan_percent_income` is calculated automatically as loan amount divided by income.
2. `app.js` sends the values to `/predict` as JSON.
3. FastAPI validates the payload against the `LoanApplication` schema and turns it into a one-row DataFrame.
4. The model returns the default probability.
5. The probability is compared with the saved threshold (`best_threshold.pkl`) to decide High or Low Risk.
6. The UI animates the gauge to the returned probability and marks the threshold on the dial.

## Project structure

```
.
├── main.py                  # FastAPI app (API + serves the UI)
├── credit_risk_model.pkl    # Trained model
├── best_threshold.pkl       # Decision threshold
├── requirements.txt
├── .python-version          # Python version used on Render
└── static/
    ├── index.html
    ├── style.css
    └── app.js
```

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open http://127.0.0.1:8000. Interactive API docs are at http://127.0.0.1:8000/docs.

## API

### `POST /predict`

Request body:

```json
{
  "person_age": 29,
  "person_income": 55000,
  "person_home_ownership": "RENT",
  "person_emp_length": 4,
  "loan_intent": "PERSONAL",
  "loan_grade": "B",
  "loan_amnt": 10000,
  "loan_int_rate": 11.5,
  "loan_percent_income": 0.18,
  "cb_person_default_on_file": "N",
  "cb_person_cred_hist_length": 5
}
```

Response:

```json
{
  "default_probability": 0.041,
  "default_prediction": 0,
  "threshold": 0.794,
  "Result": "Low Risk"
}
```

Allowed categorical values: `person_home_ownership` (RENT, MORTGAGE, OWN, OTHER), `loan_intent` (PERSONAL, EDUCATION, MEDICAL, VENTURE, HOMEIMPROVEMENT, DEBTCONSOLIDATION), `loan_grade` (A to G), `cb_person_default_on_file` (Y, N).

## Deploy on Render

1. Push this repository to GitHub.
2. In Render, choose **New > Web Service** and connect the repository.
3. Use these settings:
   - **Build command:** `pip install -r requirements.txt`
   - **Start command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Deploy. Render builds the app and gives you a public URL.

On the free plan the service sleeps when idle, so the first request after a break can take about a minute.

## Notes

- Library versions in `requirements.txt` must match the versions used to train the model, otherwise the pickled model may fail to load or behave differently.
- This project is for learning and demonstration. It should not be used for real lending decisions.
