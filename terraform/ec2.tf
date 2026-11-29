# Use the default VPC for this first VM deployment - this gets the vpc details e.g id 
data "aws_vpc" "default" {
  default = true
}

# Find the subnets that belong to the default VPC - gets the subnet using the vpc's id
data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

# Get the current Ubuntu 24.04 LTS AMI from Canonical - what is this 
data "aws_ssm_parameter" "ubuntu_ami" {
  name = "/aws/service/canonical/ubuntu/server/noble/stable/current/amd64/hvm/ebs-gp3/ami-id"
}

# Register the public SSH key you created on your Mac with AWS
resource "aws_key_pair" "jusswipe" {
  key_name   = "jusswipe-ec2"
  public_key = file(pathexpand("~/.ssh/jusswipe-ec2.pub"))
}

# Firewall for the VM
resource "aws_security_group" "jusswipe_vm" {
  name        = "jusswipe-vm-sg"
  description = "Security group for the JusSwipe VM"
  vpc_id      = data.aws_vpc.default.id

  tags = {
    Name = "jusswipe-vm-sg"
  }
}

# SSH - only from your current public IP
resource "aws_vpc_security_group_ingress_rule" "ssh" {
  security_group_id = aws_security_group.jusswipe_vm.id

  cidr_ipv4   = var.ssh_cidr
  from_port   = 22
  to_port     = 22
  ip_protocol = "tcp"
}

# HTTP - public
resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.jusswipe_vm.id

  cidr_ipv4   = "0.0.0.0/0"
  from_port   = 80
  to_port     = 80
  ip_protocol = "tcp"
}

# HTTPS - public
resource "aws_vpc_security_group_ingress_rule" "https" {
  security_group_id = aws_security_group.jusswipe_vm.id

  cidr_ipv4   = "0.0.0.0/0"
  from_port   = 443
  to_port     = 443
  ip_protocol = "tcp"
}

# Allow the EC2 instance to make outbound connections
resource "aws_vpc_security_group_egress_rule" "all_outbound" {
  security_group_id = aws_security_group.jusswipe_vm.id

  cidr_ipv4   = "0.0.0.0/0"
  ip_protocol = "-1"
}

resource "aws_instance" "jusswipe_vm" {
  ami           = data.aws_ssm_parameter.ubuntu_ami.value
  instance_type = "t3.micro"

  subnet_id = sort(tolist(data.aws_subnets.default.ids))[0]

  associate_public_ip_address = true

  key_name             = aws_key_pair.jusswipe.key_name
  iam_instance_profile = aws_iam_instance_profile.jusswipe_vm.name

  vpc_security_group_ids = [
    aws_security_group.jusswipe_vm.id
  ]

  root_block_device {
    volume_type           = "gp3"
    volume_size           = 8
    encrypted             = true
    delete_on_termination = true
  }

  # Require IMDSv2 rather than allowing the older metadata protocol
  metadata_options {
    http_tokens = "required"
  }

  tags = {
    Name = "jusswipe-vm"
  }
}

output "jusswipe_vm_public_ip" {
  value = aws_instance.jusswipe_vm.public_ip
}