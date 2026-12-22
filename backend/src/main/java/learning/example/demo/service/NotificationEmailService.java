package learning.example.demo.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class NotificationEmailService {
    private static final Logger log=LoggerFactory.getLogger(NotificationEmailService.class);
    private final JavaMailSender mail;
    private final String from;
    public NotificationEmailService(JavaMailSender mail,@Value("${app.mail.from:learnova@localhost}") String from){this.mail=mail;this.from=from;}
    public void sendStudentWelcome(String email,String name){
        try{SimpleMailMessage message=new SimpleMailMessage();message.setFrom(from);message.setTo(email);message.setSubject("Welcome to Learnova");message.setText("Hello "+name+", your Learnova student profile is ready.");mail.send(message);}
        catch(RuntimeException ex){log.warn("Could not send Learnova welcome email to {}",email,ex);}
    }
}
