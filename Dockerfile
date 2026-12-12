FROM busybox:1.36

WORKDIR /www
COPY index.html /www/index.html

EXPOSE 10000
CMD ["httpd", "-f", "-p", "10000", "-h", "/www"]
