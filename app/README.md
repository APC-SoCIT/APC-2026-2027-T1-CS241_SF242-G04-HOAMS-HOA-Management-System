# How to Run Locally

## Requirements

1. Python (Ideally v3.13.1)
2. npm
3. Docker

## Installing dependencies

### Backend

1. Open a terminal with `app/backend` as the working directory. Run this command:
    ```
    pip install -r requirements/dev.txt
    ```
    **Fallback:** If the command fails, try this instead:
    ```
    pip install django django-cors-headers django-storages djangorestframework boto3 Faker gunicorn pillow psycopg2-binary pgvector python-decouple pdfplumber google-genai django-anymail[resend] inngest
    ```

2. Check the `app/backend` directory and locate the `.env.local` file. Create a copy of the file and rename it to `.env`.

### Frontend

1. Open a terminal with `app/frontend` as the working directory. Run this command:
    ```
    npm run install
    ```

## Running the web application for the first time

1. Boot up Docker. Before moving forward, make sure that the Docker daemon is running.
2. Open a new terminal with `app/backend` as the working directory. Run this command:
    ```
    docker compose up
    ```
3. Before proceeding, wait for the terminal running Docker to finish setting up.
4. Open another new terminal with `app/backend` as the working directory. Run these commands in order:
    
    Migrate the database schema
    ```
    python manage.py migrate
    ```
    Create the database cache table (not covered by the migration)
    ```
    python manage.py createcachetable
    ```
    Create a user administrator account
    ```
    python manage.py ensure_admin
    ```
    Seed the database with mock data
    ```
    python manage.py seed_data
    ```
    Run the backend API
    ```
    python manage.py runserver
    ```
5. Open another new terminal with `app/frontend` as the working directory. Run this command:
    ```
    npm run dev
    ```

## Running the web application in the future

### Main Steps

1. Open the `app/backend` directory and read `.env.local`. Compare it to your `.env` file and add any new variables from `.env.local`.
2. Boot up Docker. Before moving forward, make sure that the Docker daemon is running.
3. Open a new terminal with `app/backend` as the working directory. Run this command:
    ```
    docker compose up
    ```
4. Before proceeding, wait for the terminal running Docker to finish setting up.
5. Open another new terminal with `app/backend` as the working directory. Run these commands:
    
    Update your database schema with any new changes
    ```
    python manage.py migrate
    ```
    Run the backend API
    ```
    python manage.py runserver 0.0.0.0:8000
    ```
6. Open another new terminal with `app/frontend` as the working directory. Run this command:
    ```
    npm run dev
    ```

### Re-seeding the database

Run in `app/backend`: This command clears the database before seeding it again (does not delete user administrator account)
```
python manage.py seed_data --clear
```

### For import errors

Run this command in the `app/backend` directory:
```
pip install -r requirements/dev.txt
```

If the command fails, try this instead:
```
pip install django django-cors-headers django-storages djangorestframework boto3 Faker gunicorn pillow psycopg2-binary pgvector python-decouple pdfplumber google-genai django-anymail[resend] inngest
```

## Full database reset

1. Open the `app/backend` directory and read `.env.local`. Compare it to your `.env` file and add any new environment variables from `.env.local`.
2. Boot up Docker. Before moving forward, make sure that the Docker daemon is running.
3. Open a new terminal with `app/backend` as the working directory. Run these commands:

    Delete the old database
    ```
    docker compose down -v
    ```
    Boot up the database with a fresh volume
    ```
    docker compose up
    ```

4. Before proceeding, wait for the terminal running Docker to finish setting up.
5. Open another new terminal with `app/backend` as the working directory. Run these commands:
    
    Migrate the database schema
    ```
    python manage.py migrate
    ```
    Create the database cache table (not covered by the migration)
    ```
    python manage.py createcachetable
    ```
    Create a user administrator account
    ```
    python manage.py ensure_admin
    ```
    Seed the database with mock data
    ```
    python manage.py seed_data
    ```

## Notes

1. Visit `http://localhost:5173` to view the website
2. The user administrator account will have email `mva.useradmin@admin.com`
3. All users use `Password123!` for their password, including the user administrator
4. Login first using the user administrator account and just note down the emails for the different roles to test their accounts
5. Use this command to execute SQL queries directly to the database: `docker exec -it postgres_db psql -U postgres`
6. Make sure to `docker compose down` when you're done testing!
