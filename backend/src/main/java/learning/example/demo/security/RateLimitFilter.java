package learning.example.demo.security;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitFilter extends OncePerRequestFilter {
    private static final int LIMIT=120;
    private final ConcurrentHashMap<String,Window> windows=new ConcurrentHashMap<>();
    @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws ServletException,IOException{
        String key=request.getRemoteAddr(); Window window=windows.compute(key,(ignored,current)->current==null||current.expired()?new Window():current);
        if(window.count++>=LIMIT){response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());response.setContentType("application/json");response.getWriter().write("{\"error\":\"Too many requests\"}");return;}
        chain.doFilter(request,response);
    }
    private static final class Window {private final long started=System.currentTimeMillis();private int count;boolean expired(){return System.currentTimeMillis()-started>60_000;}}
}
