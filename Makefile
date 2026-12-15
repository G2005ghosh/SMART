.PHONY: install ml backend frontend test lint

install:
	cd ml-service && pip install -r requirements-dev.txt
	cd backend && npm install
	cd frontend && npm install

ml:
	cd ml-service && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

backend:
	cd backend && npm run dev

frontend:
	cd frontend && npm run dev

test:
	cd ml-service && pytest
	cd backend && npm test
	cd frontend && npm test

lint:
	cd ml-service && ruff check app tests scripts
	cd backend && npm run lint
	cd frontend && npm run lint
