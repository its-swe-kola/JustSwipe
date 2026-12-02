# JustSwipe

JustSwipe is a daily basketball quiz built with Next.js. Players answer questions about NBA players, track their streaks, and compete on an overall leaderboard.

**Live demo:** [Play JustSwipe](https://13.219.204.117)

## AWS deployment

```text
Browser → HTTPS :443 → Nginx → Next.js on 127.0.0.1:3000
                        └────── Ubuntu EC2 instance ──────┘
```

- **EC2 and Nginx** serve the production build on Ubuntu. Nginx terminates TLS using a Let's Encrypt certificate for the public IP and proxies requests to Next.js. Certbot handles certificate renewal.
- **systemd** starts Next.js at boot and restarts it after a process failure. Nginx can reach the app over the VM's loopback interface.
- **Amazon Cognito** handles registration, email confirmation, and sign-in. **DynamoDB** stores daily question sets and player scores. The `overall-score` index serves ranked leaderboard entries.
- **Amazon S3** stores player images. Next.js generates signed URLs so browsers can fetch them. **EventBridge** schedules the daily question update outside the web app.
- **Terraform** defines the EC2 instance, security group, IAM role, Cognito resources, and score table. The EC2 instance role provides temporary credentials and grants scoped access to DynamoDB and S3.

## Run locally

Use Node.js 22 and npm. Set these values in a local `.env.local` file or in your shell, adjusting the regions and table names for your AWS setup.

| Variable | Value for this deployment |
| --- | --- |
| `AWS_REGION` | `us-east-1` |
| `AWS_S3_REGION` | `eu-north-1` |
| `AWS_DYNAMODB_SCORE_TABLE` | `jusswipe-score-dynamodb` |
| `AWS_DYNAMODB_QUESTION_TABLE` | `jusswipe-daily-questions` |

For local testing against AWS, use an authorized AWS profile. The regions and table names configure which resources the app uses. AWS credentials come from the SDK's credential provider chain.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `npm run check` for tests, linting, and type checking.

## Update the EC2 deployment

From the app checkout on EC2, check `git status --short` and preserve any VM-only dependency updates before pulling. With `main` checked out, install dependencies from the lockfile you intend to deploy, rebuild, and restart the service.

```bash
git pull --ff-only origin main &&
  npm ci &&
  npm run build &&
  sudo systemctl restart jusswipe
```

Check the service with `systemctl status jusswipe` and read its logs with `sudo journalctl -u jusswipe -n 50 --no-pager`. Verify signup, today's questions and images, and the leaderboard through the public HTTPS URL.
