FROM postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325
# The entrypoint runs directly as postgres. It never needs a root user switch.
RUN apk add --no-cache --upgrade busybox=1.38.0-r13 busybox-binsh=1.38.0-r13 ssl_client=1.38.0-r13 \
    && unlink /usr/local/bin/gosu
USER postgres
