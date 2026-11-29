resource "aws_iam_role" "jusswipe_vm" {
  name = "jusswipe-ec2-app"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "ec2.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "jusswipe_app" {
  name = "jusswipe-app-data"
  role = aws_iam_role.jusswipe_vm.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem"]
        Resource = "arn:aws:dynamodb:us-east-1:${data.aws_caller_identity.current.account_id}:table/jusswipe-daily-questions"
      },
      {
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem"]
        Resource = aws_dynamodb_table.scores.arn
      },
      {
        Effect   = "Allow"
        Action   = ["dynamodb:Query"]
        Resource = "${aws_dynamodb_table.scores.arn}/index/overall-score"
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject"]
        Resource = "arn:aws:s3:::jusswipe-s3-bucket/*"
      }
    ]
  })
}

resource "aws_iam_instance_profile" "jusswipe_vm" {
  name = "jusswipe-ec2-app"
  role = aws_iam_role.jusswipe_vm.name
}
